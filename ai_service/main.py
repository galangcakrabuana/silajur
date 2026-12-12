import io
import os
import time
from pathlib import Path
from typing import List, Optional, Tuple

import torch
from fastapi import Depends, FastAPI, File, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from pydantic import BaseModel
from ultralytics import YOLO

# Models bundled in ai_service/weights/ (overrideable via environment variables)
BASE_DIR = Path(__file__).resolve().parent
WEIGHTS_DIR = BASE_DIR / "weights"

MODEL_HAZARD_PATH = os.getenv(
    "MODEL_HAZARD_PATH",
    str(WEIGHTS_DIR / "road_hazard_multi_yolo11_best.pt"),
)
MODEL_SEVERITY_PATH = os.getenv(
    "MODEL_SEVERITY_PATH",
    str(WEIGHTS_DIR / "pothole_severity_yolo11_best.pt"),
)

# Keep the severity pass bounded so a busy frame cannot stall inference.
MAX_SEVERITY_INSPECTIONS = int(os.getenv("MAX_SEVERITY_INSPECTIONS", "5"))

# Resource guards: an unauthenticated/oversized image must not exhaust memory.
AI_API_KEY = os.getenv("AI_API_KEY")
MAX_IMAGE_BYTES = int(os.getenv("MAX_IMAGE_BYTES", str(10 * 1024 * 1024)))
MAX_IMAGE_DIM = int(os.getenv("MAX_IMAGE_DIM", "1600"))
Image.MAX_IMAGE_PIXELS = int(os.getenv("MAX_IMAGE_PIXELS", "40000000"))

device = "cuda:0" if torch.cuda.is_available() else "cpu"
print(f"Loading YOLO models on device: {device}")

model_hazard = YOLO(MODEL_HAZARD_PATH)
model_severity = YOLO(MODEL_SEVERITY_PATH)

app = FastAPI(
    title="Road Hazard AI Inference Service",
    description="Python Inference Engine for Surabaya Road Infrastructure (PRD Bab 7 & 8)",
    version="1.1.0",
)

# Wildcard origins + credentials is rejected by browsers, so keep an explicit
# local development allow-list and disable credentials (we use bearer tokens
# only for the Laravel API, not for this service).
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class BoundingBox(BaseModel):
    class_id: int
    class_name: str
    confidence: float
    box: List[float]  # [x1, y1, x2, y2]
    severity: str = "UNKNOWN"


class InferenceResponse(BaseModel):
    success: bool
    device: str
    latency_ms: float
    detections_count: int
    aggregate_severity: str
    primary_confidence: float
    detections: List[BoundingBox]


SEVERITY_RANK = {"UNKNOWN": 0, "LOW": 1, "MEDIUM": 2, "HIGH": 3}

# Keyword mapping keeps this service compatible with whichever label scheme the
# bundled severity model was trained on (English or Indonesian, detect or
# classify). Unmatched labels fall back to the geometric heuristic.
SEVERITY_KEYWORDS = [
    (("high", "severe", "critical", "major", "berat", "parah", "besar", "deep"), "HIGH"),
    (("medium", "moderate", "mid", "sedang", "menengah"), "MEDIUM"),
    (("low", "minor", "small", "ringan", "kecil", "shallow", "dangkal"), "LOW"),
]


def normalize_severity(raw_label: str) -> Optional[str]:
    text = (raw_label or "").lower()
    for keywords, label in SEVERITY_KEYWORDS:
        if any(keyword in text for keyword in keywords):
            return label
    return None


def heuristic_severity(class_name: str, confidence: float) -> str:
    name = (class_name or "").lower()
    if name in ("pothole", "debris"):
        return "HIGH"
    if confidence > 0.8:
        return "HIGH"
    return "MEDIUM"


def inspect_severity(crop: Image.Image) -> Tuple[Optional[str], Optional[str], Optional[float]]:
    """
    Run the dedicated severity model on a hazard crop and return
    (severity, raw_class_name, confidence). Returns (None, None, None) when the
    model cannot produce a usable label.
    """
    try:
        result = model_severity.predict(
            source=crop, conf=0.25, device=device, verbose=False
        )[0]
    except Exception:
        return None, None, None

    # Detection-style output
    boxes = getattr(result, "boxes", None)
    if boxes is not None and len(boxes) > 0:
        best = max(boxes, key=lambda b: float(b.conf[0].item()))
        raw_name = str(model_severity.names[int(best.cls[0].item())])
        severity = normalize_severity(raw_name)
        if severity:
            return severity, raw_name, round(float(best.conf[0].item()), 3)
        return None, raw_name, round(float(best.conf[0].item()), 3)

    # Classification-style output
    probs = getattr(result, "probs", None)
    if probs is not None:
        top_index = int(probs.top1)
        raw_name = str(model_severity.names[top_index])
        severity = normalize_severity(raw_name)
        if severity:
            return severity, raw_name, round(float(probs.top1conf.item()), 3)
        return None, raw_name, round(float(probs.top1conf.item()), 3)

    return None, None, None


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "device": device,
        "models": {
            "road_hazard_multi": {
                "task": model_hazard.task,
                "classes": model_hazard.names,
                "path": MODEL_HAZARD_PATH,
            },
            "pothole_severity": {
                "task": model_severity.task,
                "classes": model_severity.names,
                "path": MODEL_SEVERITY_PATH,
            },
        },
        "severity_strategy": "severity-model + heuristic fallback",
    }


def require_api_key(x_api_key: str | None = Header(default=None, alias="X-API-Key")):
    """Optional shared-secret guard. Active only when AI_API_KEY is configured."""
    if AI_API_KEY and x_api_key != AI_API_KEY:
        raise HTTPException(status_code=401, detail="API key tidak valid atau tidak ada.")


@app.post("/predict", response_model=InferenceResponse, dependencies=[Depends(require_api_key)])
async def predict_image(file: UploadFile = File(...)):
    content_type = file.content_type or ""
    if not content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Hanya file gambar yang didukung.")

    t0 = time.time()
    try:
        image_bytes = await file.read()
        if len(image_bytes) > MAX_IMAGE_BYTES:
            raise HTTPException(
                status_code=413,
                detail=f"Ukuran gambar melebihi batas {MAX_IMAGE_BYTES // (1024 * 1024)}MB.",
            )
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")

        # Bound compute for very large captures (e.g. 12MP phone photos).
        if max(image.size) > MAX_IMAGE_DIM:
            image.thumbnail((MAX_IMAGE_DIM, MAX_IMAGE_DIM))
    except HTTPException:
        raise
    except Image.DecompressionBombError:
        raise HTTPException(status_code=413, detail="Dimensi gambar terlalu besar.")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Gagal membaca gambar: {str(e)}")

    # 1. Run multi-hazard detection
    results = model_hazard.predict(source=image, conf=0.25, device=device, verbose=False)
    detections: List[BoundingBox] = []

    for r in results:
        for box in r.boxes:
            cls_id = int(box.cls[0].item())
            cls_name = str(model_hazard.names[cls_id])
            conf = float(box.conf[0].item())
            xyxy = [round(float(x), 2) for x in box.xyxy[0].tolist()]

            detections.append(
                BoundingBox(
                    class_id=cls_id,
                    class_name=cls_name,
                    confidence=round(conf, 3),
                    box=xyxy,
                    severity="UNKNOWN",
                )
            )

    # Primary detection is the most confident one, independent of model order.
    detections.sort(key=lambda d: d.confidence, reverse=True)

    # 2. Resolve severity with the dedicated model for the strongest hazards.
    for index, detection in enumerate(detections):
        if index >= MAX_SEVERITY_INSPECTIONS:
            detection.severity = heuristic_severity(detection.class_name, detection.confidence)
            continue

        x1, y1, x2, y2 = detection.box
        left = max(0, int(x1) - 8)
        top = max(0, int(y1) - 8)
        right = min(image.width, int(x2) + 8)
        bottom = min(image.height, int(y2) + 8)

        severity = None
        if right > left and bottom > top:
            crop = image.crop((left, top, right, bottom))
            severity, _raw_name, _conf = inspect_severity(crop)

        detection.severity = severity or heuristic_severity(
            detection.class_name, detection.confidence
        )

    aggregate = "UNKNOWN"
    for detection in detections:
        if SEVERITY_RANK.get(detection.severity, 0) > SEVERITY_RANK.get(aggregate, 0):
            aggregate = detection.severity

    latency = round((time.time() - t0) * 1000, 2)

    return InferenceResponse(
        success=True,
        device=device,
        latency_ms=latency,
        detections_count=len(detections),
        aggregate_severity=aggregate,
        primary_confidence=detections[0].confidence if detections else 0.0,
        detections=detections,
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8001)
