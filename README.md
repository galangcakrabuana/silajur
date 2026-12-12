# SiLajur — AI Smart Road Intelligence (Surabaya)

Platform Pengawasan dan Manajemen Kerusakan Jalan Kota Surabaya berbasis Web.

## Struktur Project (Monorepo)

```text
road-intelligence/
├── backend/       # Laravel 12 API + Sanctum RBAC + SQLite Database
├── frontend/      # React 19 + TypeScript + Vite + Leaflet GIS
└── ai_service/    # Python FastAPI Inference Engine (Ultralytics YOLO11 CUDA/CPU)
```

## Prasyarat & Setup Awal

### 1. Backend Laravel (Port `:8000`)
```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
php artisan storage:link
php artisan serve --host=0.0.0.0 --port=8000
```

### 2. Python AI YOLO11 Engine (Port `:8001`)
Bobot model YOLO11 sudah dibundel di `ai_service/weights/` (`road_hazard_multi_yolo11_best.pt` dan `pothole_severity_yolo11_best.pt`) dan dapat di-override melalui environment variables `MODEL_HAZARD_PATH` / `MODEL_SEVERITY_PATH` (lihat `ai_service/.env.example`).

Layanan `/predict` memakai model hazard untuk deteksi, lalu model severity untuk menilai tiap deteksi (dengan fallback heuristik bila label model tidak dikenali). Backend memanggil layanan ini lewat `AI_SERVICE_URL` (default `http://127.0.0.1:8001`), yang didefinisikan di `backend/.env`.

Jika `AI_API_KEY` diisi (samakan di `backend/.env` dan `ai_service/.env`), `/predict` mewajibkan header `X-API-Key`. Browser tidak mengakses port AI secara langsung: pratinjau foto memakai proxy terautentikasi `POST /api/v1/ai/preview`, dan status layanan dibaca lewat `GET /api/v1/admin/health`.

```bash
cd ai_service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python3 main.py
```

### 3. Frontend Portal (Port `:3000`)
Dataset status jalan Surabaya untuk peta GIS sudah tersedia di `frontend/public/surabaya_road_status.geojson` (atau dapat dibangun ulang melalui `frontend/scripts/build_surabaya_roads.py`).

```bash
cd frontend
npm install
npm run dev
```

Buka di browser: `http://localhost:3000`
