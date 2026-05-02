# Brain Tumor Attention Backend

FastAPI backend for attention-guided brain tumor classification with consistency constraints.

## Current Progress (Completed So Far)

- Project structure is ready (`app`, `scripts`, `data`, `artifacts`).
- Python virtual environment created in `.venv`.
- Dependencies installed successfully from `requirements.txt`.
- Kaggle dataset downloaded and prepared in:
  - `data/brain_tumor_mri/train`
  - `data/brain_tumor_mri/val`
- API smoke test passed:
  - `GET /health` returned `{"status":"ok"}`
- First successful training run completed via `POST /api/train`:
  - Checkpoint created: `artifacts/first_train/model.pt`
  - 1-epoch sanity result: train loss `0.7382`, val accuracy `0.6994`
- Inference smoke test passed via `POST /api/predict` using the trained checkpoint.

## Completed Experiments

✅ 3-model experiment suite completed via `POST /api/experiments/run`:
- Generated outputs in `artifacts/experiments`:
  - `metrics.csv`, `metrics.md` - Results tables
  - `baseline.pt`, `attention.pt`, `full.pt` - Trained models
- Results: +3.56% accuracy improvement (Baseline 83.75% → Consistency 87.31%)

## Remaining Work

- Run repeated experiments (`POST /api/experiments/repeat`) with multiple seeds for statistical robustness
- Generate visualization figures (attention comparisons, consistency proofs)
- Complete frontend AnalysisPage visualization rendering
- Optional deployment hardening:
  - add Docker/deploy config
  - pin dependency versions
  - add automated tests/CI

## Frontend Integration (Current Valid Options)

Frontend folder: `Frontend/` (separate from backend app code, integrated via API).

Only these model options are now valid in frontend and mapped to real backend checkpoints:
- `auto` -> `artifacts/first_train/model.pt`
- `baseline` -> `artifacts/repeat_experiments/seed_42/baseline.pt`
- `attention` -> `artifacts/repeat_experiments/seed_42/attention.pt`

Removed old/non-existent frontend model names (`vgg16`, `resnet18`, `resnet50`, `ensemble`).

## Frontend Visualizations (Backend-Aligned)

Frontend now shows only visualizations backed by current backend output:
- Confidence distribution (tumor vs healthy)
- Class probabilities (glioma, meningioma, no tumor, pituitary)

Removed old synthetic/placeholder charts that were not produced by backend output.

## Next Step Command (Copy-Paste)

Use these PowerShell commands to run the 3 required experiments now:

```powershell
# from project root
.\.venv\Scripts\python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Open a second terminal in the same folder and run:

```powershell
$body = @{
  train_dir = "data/brain_tumor_mri/train"
  val_dir = "data/brain_tumor_mri/val"
  epochs = 20
  batch_size = 16
  learning_rate = 0.001
  image_size = 224
  num_workers = 2
  output_dir = "artifacts/experiments"
} | ConvertTo-Json

Invoke-RestMethod -Method Post `
  -Uri "http://127.0.0.1:8000/api/experiments/run" `
  -ContentType "application/json" `
  -Body $body | ConvertTo-Json -Depth 8
```

Expected generated files:
- `artifacts/experiments/metrics.csv`
- `artifacts/experiments/metrics.md`
- `artifacts/experiments/baseline.pt`
- `artifacts/experiments/attention.pt`
- `artifacts/experiments/full.pt`

## Features

- Custom CNN classifier (`AttentionTumorCNN`)
- Training-time attention regularization
- Attention consistency across augmentations
- REST endpoints for training and inference

## Setup

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

## Run API

```bash
uvicorn app.main:app --reload
```

## Endpoints

- `GET /health`
- `POST /api/train`
- `POST /api/experiments/run`
- `POST /api/experiments/repeat`
- `POST /api/predict`

## Dataset Format

Use class-folder structure supported by `torchvision.datasets.ImageFolder`:

```text
train/
  glioma/
  meningioma/
  no_tumor/
  pituitary/
val/
  glioma/
  meningioma/
  no_tumor/
  pituitary/
```

## Notes

- Current consistency implementation uses horizontal flip and inverse flip alignment.
- You can extend this with rotations/affine transforms and geometric inverse warping.

## Run The 3 Required Experiments

Call `POST /api/experiments/run` with:

```json
{
  "train_dir": "path/to/train",
  "val_dir": "path/to/val",
  "epochs": 20,
  "batch_size": 16,
  "learning_rate": 0.001,
  "image_size": 224,
  "num_workers": 2,
  "output_dir": "artifacts/experiments"
}
```

This endpoint trains:
- Baseline: classification only
- + Attention: classification + attention compactness
- + Consistency: classification + attention + consistency

Output files:
- `artifacts/experiments/metrics.csv`
- `artifacts/experiments/metrics.md`
- `artifacts/experiments/baseline.pt`
- `artifacts/experiments/attention.pt`
- `artifacts/experiments/full.pt`

## Visual Proof From Prediction

Use `POST /api/predict` with:
- `save_visuals=true`
- `visuals_dir=artifacts/visual_proof`

Response includes:
- `saved_input_path`
- `saved_attention_path`

This lets you compare attention quality between checkpoints (e.g., baseline vs full model).

## Full Research Pipeline (3-5 Runs + Figures)

Call `POST /api/experiments/repeat`:

```json
{
  "train_dir": "path/to/train",
  "val_dir": "path/to/val",
  "seeds": [42, 123, 999, 2024, 7],
  "epochs": 20,
  "batch_size": 16,
  "learning_rate": 0.001,
  "image_size": 224,
  "num_workers": 2,
  "lambda_attention": 0.1,
  "lambda_consistency": 0.2,
  "output_dir": "artifacts/repeat_experiments",
  "visuals_dir": "artifacts/figures",
  "examples_per_comparison": 6
}
```

Outputs include:
- Per-run metrics CSV: `metrics_per_run.csv`
- Aggregate metrics CSV (mean/std): `metrics_aggregate.csv`
- Paper table markdown: `metrics_aggregate.md`
- Accuracy/F1 bar chart: `accuracy_f1_comparison.png`
- 436-6 attention comparison figures: input vs baseline vs full
- 4-6 consistency proof figures with difference maps
