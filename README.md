# WasteWise — AI-Powered Waste Segregation & Recycling Guidance

<p align="left">
  <img src="https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript%20%2B%20Vite-3b82f6?style=flat-square" alt="Frontend" />
  <img src="https://img.shields.io/badge/3D%20%26%20Charts-Three.js%20%2B%20Recharts-84cc16?style=flat-square" alt="Three.js and Recharts" />
  <img src="https://img.shields.io/badge/Backend-FastAPI%20%2B%20SQLAlchemy-10b981?style=flat-square" alt="FastAPI" />
  <img src="https://img.shields.io/badge/AI%20Model-PyTorch%20MobileNetV3--Large-ee4c2c?style=flat-square" alt="PyTorch MobileNetV3-Large" />
  <img src="https://img.shields.io/badge/Database-SQLite-0ea5e9?style=flat-square" alt="SQLite" />
</p>

**WasteWise** is a full-stack computer-vision web application for waste classification and recycling guidance. It pairs a trained **PyTorch MobileNetV3-Large** image classifier (9 waste categories, ~89.13% test accuracy) with a decoupled, configurable **recycling rules engine**, persistent **SQLite** prediction history, **Recharts** analytics, and a restrained, accessible **Three.js** hero visualization.

---

## Key Features

- **Real MobileNetV3-Large Inference**: Loads `best_mobilenetv3_waste.pth` and `waste_classes.json` once at FastAPI startup and runs deterministic inference in `torch.inference_mode()` with softmax probabilities.
- **Decoupled Recycling Rules Engine**: Separates visual category prediction from disposal logic (`Recyclable`, `Conditionally Recyclable`, `Generally Not Recyclable`) so guidance can be updated without retraining the model.
- **Drag-and-Drop Classification Workflow**: Supports `JPG`, `JPEG`, `PNG`, and `WEBP` uploads up to 10 MB with client + server content verification, image preview (replace/remove), confidence bar, and top-3 candidate scores.
- **Persistent Prediction History**: Stores metadata in SQLite and uploaded images under `backend/uploads/` with safe UUID filenames. Supports category search, status filtering, newest/oldest sorting, pagination, detail inspection modal, and confirmed deletion.
- **Live Analytics Dashboard**: Computes real-time totals, recyclable breakdowns, most frequent category, and daily activity charts using Recharts directly from database records.
- **Responsive Environmental UI + Three.js**: Dark charcoal and forest-green glassmorphic design with a lazy-loaded Three.js renewal core, automatic WebGL fallback, `prefers-reduced-motion` support, and mobile-friendly navigation.
- **Security-First Design**: Validates image headers via Pillow (never trusts file extensions alone), prevents path traversal on deletion, and never exposes internal OS filesystem paths in API responses.

---

## Recycling Classification Rules

| Predicted Category | Recycling Status | Default Disposal Guidance |
|---|---|---|
| **Cardboard** | `Recyclable` | Generally recyclable if clean and dry |
| **Paper** | `Recyclable` | Generally recyclable if clean and dry |
| **Glass** | `Recyclable` | Generally recyclable through appropriate glass collection programs |
| **Metal** | `Recyclable` | Generally recyclable through suitable metal collection programs |
| **Plastic** | `Conditionally Recyclable` | Depends on the plastic type and local recycling facilities |
| **Textile Trash** | `Conditionally Recyclable` | Reuse or textile recycling where available; otherwise check local disposal rules |
| **Food Organics** | `Conditionally Recyclable` | Compost or use an organic-waste collection service where available |
| **Vegetation** | `Conditionally Recyclable` | Compost or use green-waste collection where available |
| **Miscellaneous Trash** | `Generally Not Recyclable` | Not recyclable by default; check for specialist disposal options |

> **Important Note:** The AI model identifies the likely visual category from the image rather than exact material composition, resin codes, contamination, or municipal eligibility. Recycling rules vary by location and local facilities.

---

## Architecture & Project Structure

```text
WasteWise/
├── frontend/                     # React + Vite + TypeScript + Tailwind CSS
│   ├── src/
│   │   ├── components/           # UploadDropzone, HeroScene (Three.js), Charts, Modals, Layout
│   │   ├── pages/                # HomePage, HistoryPage, StatisticsPage
│   │   ├── services/api.ts       # Typed REST API client
│   │   ├── hooks/                # Accessibility hooks (useReducedMotion)
│   │   ├── types/waste.ts        # Shared TypeScript interfaces
│   │   └── utils/wasteMeta.ts    # Category icons, status colors, local timestamp formatting
│   ├── package.json
│   └── .env.example
├── backend/                      # FastAPI + PyTorch + SQLAlchemy + SQLite
│   ├── app/
│   │   ├── main.py               # App entrypoint, lifespan model loading, CORS, /uploads mount
│   │   ├── api/routes.py         # /api/health, /api/predict, /api/history, /api/stats
│   │   ├── core/config.py        # Pydantic Settings & environment configuration
│   │   ├── models/prediction.py  # SQLAlchemy PredictionHistory model
│   │   ├── schemas/prediction.py # Pydantic response schemas
│   │   ├── services/
│   │   │   ├── model_service.py          # MobileNetV3-Large loader & inference
│   │   │   ├── image_preprocessing.py    # Pillow content validation & transforms
│   │   │   └── recycling_rules.py        # Configurable disposal rules engine
│   │   └── database.py           # SQLite engine & auto-table creation
│   ├── tests/test_api.py         # Pytest integration suite
│   ├── uploads/                  # Local image storage (gitignored except .gitkeep)
│   ├── requirements.txt
│   └── .env.example
├── model/                        # Place trained weights here (weights gitignored)
│   ├── best_mobilenetv3_waste.pth
│   └── waste_classes.json
├── .gitignore
└── README.md
```

---

## Model Setup (Copying from Google Colab)

Model weights (`*.pth`) are excluded from Git via `.gitignore`. Before starting the backend:

1. Download `best_mobilenetv3_waste.pth` and `waste_classes.json` from your Google Colab training run (or Google Drive).
2. Place both files in the `model/` directory:
   ```text
   model/
   ├── best_mobilenetv3_waste.pth
   └── waste_classes.json
   ```
3. **Architecture & Preprocessing Details**:
   - Backbone: `torchvision.models.mobilenet_v3_large` with `classifier[3] = nn.Linear(1280, 9)`
   - Expected input size: `224 × 224` RGB normalized with ImageNet mean `(0.485, 0.456, 0.406)` and std `(0.229, 0.224, 0.225)`
   - Configurable resize mode via `PREPROCESS_RESIZE_MODE` (`resize` or `center_crop`) in `backend/.env`
   - If the model files are missing, `/api/health` reports `model_loaded: false` and `/api/predict` returns HTTP `503` instead of fake predictions.

---

## Local Installation & Running

### Prerequisites

- **Python** 3.10+ (tested on Python 3.13)
- **Node.js** 18+ and **npm**

### 1. Start the Backend (FastAPI)

**Windows (PowerShell):**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

**macOS / Linux:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

- API Base URL: `http://127.0.0.1:8000`
- Swagger UI Docs: `http://127.0.0.1:8000/docs`
- Health Endpoint: `http://127.0.0.1:8000/api/health`

### 2. Start the Frontend (React + Vite)

Open a second terminal:

```bash
cd frontend
npm install
cp .env.example .env   # On PowerShell: copy .env.example .env
npm run dev
```

- Frontend URL: `http://localhost:5173`

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Backend readiness, loaded model metadata, class names, and preprocessing config |
| `POST` | `/api/predict` | Upload image (`multipart/form-data`, field `file`), run inference, save record & image |
| `GET` | `/api/history` | Paginated history with `search`, `recycling_status`, and `sort` (`newest` \| `oldest`) |
| `GET` | `/api/history/{id}` | Retrieve a single saved prediction record |
| `DELETE` | `/api/history/{id}` | Delete a prediction record and safely remove its stored image file |
| `GET` | `/api/stats` | Aggregated statistics computed from SQLite records |

### Quick `curl` Examples

```bash
# 1. Check backend & model readiness
curl http://127.0.0.1:8000/api/health

# 2. Run waste classification
curl -X POST http://127.0.0.1:8000/api/predict \
  -F "file=@path/to/waste_image.jpg"

# 3. Query filtered history
curl "http://127.0.0.1:8000/api/history?page=1&page_size=12&search=Plastic&sort=newest"

# 4. Fetch dashboard analytics
curl http://127.0.0.1:8000/api/stats

# 5. Delete a prediction record
curl -X DELETE http://127.0.0.1:8000/api/history/1
```

---

## Testing & Verification

Run the automated backend integration tests:

```bash
# From project root (Windows)
backend\.venv\Scripts\python.exe -m pytest backend\tests -v

# macOS / Linux
backend/.venv/bin/pytest backend/tests -v
```

Build and type-check the frontend production bundle:

```bash
cd frontend
npm run build
```

### Verification Checklist

- [x] `GET /api/health` confirms `MobileNetV3-Large` loaded with all 9 classes
- [x] Drag-and-drop & file picker accept `JPG`/`JPEG`/`PNG`/`WEBP` (≤ 10 MB) and reject invalid files
- [x] Prediction displays image, category, confidence %, status badge, disposal guidance, and local timestamp
- [x] Predictions and uploaded images persist across FastAPI restarts in SQLite and `backend/uploads/`
- [x] History supports search, recycling status filtering, sorting, pagination, detail view, and confirmed deletion
- [x] Statistics page renders real Recharts analytics and clean empty states
- [x] Responsive across desktop, tablet, and mobile with lazy-loaded Three.js and WebGL fallback
