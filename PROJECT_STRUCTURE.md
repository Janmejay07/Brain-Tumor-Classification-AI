# Brain Tumor AI Detection - Project Structure

This project is organized into three main parts: **Frontend**, **Backend**, and **Data**.

```
New folder (2)/
├── .venv/                           # Python virtual environment
├── Backend/                          # Backend API & ML Models
├── Frontend/                         # React/TypeScript Frontend
├── data/                             # Brain tumor MRI dataset
└── PROJECT_STRUCTURE.md              # This file
```

---

## 📦 Part 1: Backend

Complete FastAPI backend with PyTorch deep learning models for brain tumor classification.

### Location
```
Backend/
├── app/                              # Source code (Python)
│   ├── main.py                       # FastAPI app initialization
│   ├── schemas.py                    # Pydantic models (request/response)
│   ├── models/
│   │   ├── __init__.py
│   │   ├── network.py                # AttentionTumorCNN architecture
│   │   └── losses.py                 # Custom loss functions
│   ├── routers/
│   │   ├── __init__.py
│   │   ├── train.py                  # Training endpoints
│   │   └── inference.py              # Prediction endpoints
│   ├── services/
│   │   ├── __init__.py
│   │   ├── training.py               # Training logic
│   │   ├── inference.py              # Prediction logic
│   │   └── reporting.py              # Metrics & visualizations
│   ├── README.md                     # Backend documentation
│   └── __pycache__/
│
├── artifacts/                        # Model checkpoints & outputs
│   ├── first_train/
│   │   └── model.pt                  # Initial training checkpoint
│   ├── experiments/
│   │   ├── baseline.pt               # Baseline model
│   │   ├── attention.pt              # +Attention model
│   │   ├── full.pt                   # +Consistency model
│   │   ├── metrics.csv               # Experiment metrics
│   │   └── metrics.md                # Markdown results table
│   ├── figures/                      # Generated visualizations
│   └── repeat_experiments/           # Multi-seed experiment results
│       └── seed_42/
│           ├── baseline.pt
│           ├── attention.pt
│           └── full.pt
│
├── scripts/                          # Data & utility scripts
│   ├── download_kaggle_brain_tumor_dataset.py
│   └── run_kaggle_research_pipeline.py
│
├── requirements.txt                  # Python dependencies
├── README.md                         # Main backend README
└── README.pdf                        # Backend documentation (PDF)
```

### Key Features
- **FastAPI** REST endpoints for training and inference
- **PyTorch** CNN with integrated attention mechanism
- **Custom losses** for attention regularization and consistency
- **Real-time metrics** (accuracy, precision, recall, F1, ROC-AUC)
- **Reproducible experiments** with deterministic seeding

### Quick Start
```bash
cd Backend
pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### API Documentation
Once running, visit:
- Swagger UI: http://127.0.0.1:8000/docs
- ReDoc: http://127.0.0.1:8000/redoc

---

## 🎨 Part 2: Frontend

React + TypeScript frontend for uploading MRI images and viewing AI analysis results.

### Location
```
Frontend/                              # React/TypeScript application
├── src/
│   ├── App.tsx                       # Main app component
│   ├── main.tsx                      # App entry point
│   ├── index.css                     # Global styles
│   ├── vite-env.d.ts
│   ├── pages/
│   │   ├── HomePage.tsx              # Landing page
│   │   ├── UploadPage.tsx            # Image upload interface
│   │   ├── AnalysisPage.tsx          # Results & visualization
│   │   ├── HistoryPage.tsx           # Past analyses
│   │   └── AboutPage.tsx             # Project info
│   ├── components/
│   │   ├── Navigation.tsx            # Header/navigation
│   │   ├── LoadingSpinner.tsx        # Loading UI
│   │   └── VisualizationCharts.tsx   # Result charts
│   └── lib/
│       ├── api.ts                    # Backend API client
│       └── supabase.ts               # Database config (optional)
│
├── public/                           # Static assets
├── index.html                        # HTML template
├── package.json                      # Node dependencies
├── tsconfig.json                     # TypeScript config
├── vite.config.ts                    # Vite config
├── tailwind.config.js                # Tailwind CSS config
└── postcss.config.js                 # PostCSS config
```

### Key Features
- **React Router** for multi-page navigation
- **Framer Motion** for smooth animations
- **Tailwind CSS** for responsive design
- **Lucide Icons** for UI icons
- **Drag-and-drop** image upload
- **Real-time analysis** visualization
- **Model selection** (Baseline, Attention, Full)

### Quick Start
```bash
cd Frontend
npm install
npm run dev
```

Visit: http://localhost:5173

### Build for Production
```bash
npm run build
npm run preview
```

---

## 📊 Part 3: Data

Brain tumor MRI dataset organized by training/validation splits and tumor classes.

### Location
```
data/
└── brain_tumor_mri/
    ├── train/                        # Training images
    │   ├── glioma/                   # Glioma tumors (~1426 images)
    │   ├── meningioma/               # Meningioma tumors (~1339 images)
    │   ├── notumor/                  # Healthy scans (~1595 images)
    │   └── pituitary/                # Pituitary tumors (~1457 images)
    └── val/                          # Validation images
        ├── glioma/                   # Glioma tumors (~300 images)
        ├── meningioma/               # Meningioma tumors (~300 images)
        ├── notumor/                  # Healthy scans (~405 images)
        └── pituitary/                # Pituitary tumors (~300 images)
```

### Dataset Info
- **Total Images**: ~7,800 MRI scans
- **Classes**: 4 (Glioma, Meningioma, No Tumor, Pituitary)
- **Train/Val Split**: ~85% / ~15%
- **Image Format**: PNG, 512×512 pixels
- **Source**: Kaggle Brain Tumor MRI Dataset

### Download Dataset
```bash
cd Backend
python scripts/download_kaggle_brain_tumor_dataset.py
```

---

## 🔄 Integration Points

### Backend ↔ Frontend
```
POST /api/predict
├── Request: Multipart form (image + model checkpoint)
└── Response: Prediction + confidence + attention map + probabilities

POST /api/train
├── Request: Training parameters
└── Response: Training history + checkpoint path

POST /api/experiments/run
├── Request: Experiment configuration
└── Response: 3-model results + metrics table

POST /api/experiments/repeat
├── Request: Repeat configuration with seeds
└── Response: Aggregate results + visualizations
```

### Environment & Ports
- **Backend**: http://127.0.0.1:8000
- **Frontend**: http://127.0.0.1:5173
- **Database** (optional): Supabase config in `Frontend/src/lib/supabase.ts`

---

## 📋 File Purposes

### Backend Files
| File | Purpose |
|------|---------|
| `app/main.py` | FastAPI app with routes and CORS setup |
| `app/schemas.py` | Pydantic models for API validation |
| `app/models/network.py` | AttentionTumorCNN PyTorch model |
| `app/models/losses.py` | Custom loss functions |
| `app/routers/train.py` | Training endpoints |
| `app/routers/inference.py` | Inference endpoints |
| `app/services/training.py` | Training logic & experiment runner |
| `app/services/inference.py` | Prediction & attention map logic |
| `app/services/reporting.py` | Visualization generation |
| `requirements.txt` | Python package dependencies |

### Frontend Files
| File | Purpose |
|------|---------|
| `src/App.tsx` | Main routing component |
| `src/pages/*.tsx` | Page components (Home, Upload, Analysis, History, About) |
| `src/components/*.tsx` | Reusable UI components |
| `src/lib/api.ts` | Backend API client functions |
| `package.json` | Node.js dependencies |
| `vite.config.ts` | Vite build configuration |
| `tailwind.config.js` | Tailwind CSS theming |

---

## 🚀 Project Status

### ✅ Completed
- ✓ Backend API structure with 5 endpoints
- ✓ PyTorch model architecture (AttentionTumorCNN)
- ✓ Training pipeline with custom losses
- ✓ 3-model experiment suite
- ✓ Metrics tracking & reporting
- ✓ Frontend UI with image upload
- ✓ Frontend navigation & pages
- ✓ API integration (partial)
- ✓ Dataset preparation

### 📊 Results
**3-Model Experiment Results** (`Backend/artifacts/experiments/metrics.md`):
| Model | Accuracy | Precision | Recall | F1 | ROC-AUC |
|-------|----------|-----------|--------|-----|---------|
| Baseline | 83.75% | 85.99% | 83.75% | 83.90% | 94.99% |
| + Attention | 85.31% | 86.15% | 85.31% | 84.87% | 94.85% |
| + Consistency | **87.31%** | **87.47%** | **87.31%** | **87.21%** | **96.34%** |

### 🚧 Next Steps
- [ ] Complete AnalysisPage visualization rendering
- [ ] Implement HistoryPage functionality
- [ ] Run repeated experiments with multiple seeds
- [ ] Generate attention comparison figures
- [ ] Add user authentication
- [ ] Deploy to production (Docker + Cloud)
- [ ] Add automated tests

---

## 🛠️ Development Commands

### Backend Development
```bash
# Install dependencies
cd Backend
pip install -r requirements.txt

# Start API server
python -m uvicorn app.main:app --reload

# Run training
python -m app.services.training

# Download dataset
python scripts/download_kaggle_brain_tumor_dataset.py
```

### Frontend Development
```bash
# Install dependencies
cd Frontend
npm install

# Start dev server with hot reload
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Project Management
```bash
# Total project line count
find . -type f \( -name "*.py" -o -name "*.tsx" -o -name "*.ts" \) | xargs wc -l

# Check Python syntax
python -m py_compile Backend/app/**/*.py

# Type check TypeScript
npm run build (in Frontend/)
```

---

## 📚 Documentation

- **Backend**: See [Backend/app/README.md](Backend/app/README.md)
- **Frontend**: See [Frontend/README.md](Frontend) (to be created)
- **Project Main**: See [Backend/README.md](Backend/README.md)

---

## 🔐 Security Notes

- **API Keys**: Store in `.env` files (not committed)
- **CORS**: Configured for localhost:5173 (update for production)
- **Model Checkpoints**: Large files, consider S3/cloud storage
- **Database**: Use Supabase with row-level security (if implementing)

---

## 📝 Git Ignore Recommendations

```
.venv/
__pycache__/
*.pyc
.pytest_cache/
node_modules/
dist/
build/
*.egg-info/
.env
.env.local
artifacts/experiments/
data/brain_tumor_mri/
```

---

**Created**: May 3, 2026  
**Last Updated**: May 3, 2026
