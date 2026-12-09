import io
import os
import time
from pathlib import Path
from typing import List
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from PIL import Image
import torch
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

device = "cuda:0" if torch.cuda.is_available() else "cpu"
print(f"Loading YOLO models on device: {device}")

model_hazard = YOLO(MODEL_HAZARD_PATH)
model_severity = YOLO(MODEL_SEVERITY_PATH)

app = FastAPI(
    title="Road Hazard AI Inference Service",
    description="Python Inference Engine for Surabaya Road Infrastructure (PRD Bab 7 & 8)",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class BoundingBox(BaseModel):
    class_id: int
    class_name: str
    confidence: float
    box: List[float]  # [x1, y1, x2, y2]
    severity: str = "medium"

class InferenceResponse(BaseModel):
    success: bool
    device: str
    latency_ms: float
    detections_count: int
    detections: List[BoundingBox]

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "device": device,
        "models": {
            "road_hazard_multi": {"classes": model_hazard.names, "path": MODEL_HAZARD_PATH},
            "pothole_severity": {"classes": model_severity.names, "path": MODEL_SEVERITY_PATH}
        }
    }

@app.post("/predict", response_model=InferenceResponse)
async def predict_image(file: UploadFile = File(...)):
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Hanya file gambar yang didukung.")

    t0 = time.time()
    try:
        image_bytes = await file.read()
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Gagal membaca gambar: {str(e)}")

    # 1. Run multi-hazard detection
    results = model_hazard.predict(source=image, conf=0.25, device=device)
    detections = []

    for r in results:
        for box in r.boxes:
            cls_id = int(box.cls[0].item())
            cls_name = model_hazard.names[cls_id]
            conf = float(box.conf[0].item())
            xyxy = [round(float(x), 2) for x in box.xyxy[0].tolist()]

            # Determine severity
            severity = "HIGH" if cls_name in ["pothole", "debris"] else "MEDIUM"
            if conf > 0.8:
                severity = "HIGH"

            detections.append(BoundingBox(
                class_id=cls_id,
                class_name=cls_name,
                confidence=round(conf, 3),
                box=xyxy,
                severity=severity
            ))

    latency = round((time.time() - t0) * 1000, 2)

    return InferenceResponse(
        success=True,
        device=device,
        latency_ms=latency,
        detections_count=len(detections),
        detections=detections
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
