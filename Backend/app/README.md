# Brain Tumor Attention Backend

FastAPI backend for attention-guided brain tumor classification with consistency constraints. This backend provides REST APIs for model training, experimentation, and real-time inference on MRI images.

## Architecture Overview

```
app/
├── main.py              # FastAPI application setup, CORS middleware, routers
├── schemas.py           # Pydantic models for request/response validation
├── models/
│   ├── network.py       # AttentionTumorCNN neural network architecture
│   ├── losses.py        # Custom loss functions (attention, consistency, classification)
│   └── __init__.py
├── routers/
│   ├── train.py         # Training and experiment endpoints
│   ├── inference.py     # Inference and prediction endpoints
│   └── __init__.py
└── services/
    ├── training.py      # Model training logic, experiment runner
    ├── inference.py     # Prediction and attention map generation
    ├── reporting.py     # Visualization and metrics reporting
    └── __init__.py
```

## Core Components

### 1. **Network Architecture** (`models/network.py`)

**`AttentionTumorCNN`** - A custom convolutional neural network with integrated attention:

- **Feature Extraction**: 4 convolutional blocks with batch normalization and ReLU
  - Conv2d (3 → 32) + Conv2d (32 → 64) + Conv2d (64 → 128) + Conv2d (128 → 256)
  - Max pooling after each block for spatial dimension reduction
- **Global Average Pooling**: Reduces spatial dimensions to 1×1
- **Classifier**: Linear layer (256 → num_classes)
- **Attention Mechanism**: Grad-CAM inspired class-specific weighted attention maps

### 2. **Loss Functions** (`models/losses.py`)

Three complementary loss functions for training:

- **`classification_loss`**: Standard cross-entropy for tumor classification
- **`attention_compactness_loss`**: Regularizes attention maps to focus on relevant regions
- **`consistency_loss`**: Ensures consistent predictions across augmented versions of same image

### 3. **Training Service** (`services/training.py`)

Handles model training and experiments:

- **`TrainConfig`**: Configuration dataclass with all hyperparameters
- **`train_model(config)`**: Single training run on provided dataset
- **`run_experiments(config, output_dir)`**: Runs 3 model variants (Baseline, +Attention, +Consistency)
- **`run_repeated_experiments(config, seeds, output_dir)`**: Multiple runs with different random seeds for statistical significance
- **Features**:
  - Deterministic seed setting for reproducibility
  - ImageFolder dataset loading with automatic class discovery
  - Balanced data sampling
  - Real-time metric tracking (accuracy, precision, recall, F1, ROC-AUC)
  - Checkpoint saving

### 4. **Inference Service** (`services/inference.py`)

Real-time prediction and visualization:

- **`load_model(checkpoint_path)`**: Load trained model from checkpoint
- **`preprocess_image(image_bytes)`**: Convert uploaded image to normalized tensor
- **`predict_with_attention(model, tensor)`**: Generate prediction + attention map
- **`save_visual_proof(input_image, attention_map, output_dir)`**: Save visualization artifacts

### 5. **Reporting Service** (`services/reporting.py`)

Visualization and analysis outputs:

- **`create_attention_comparison_figure()`**: Side-by-side attention maps (Baseline vs Full)
- **`create_consistency_proof_figure()`**: Demonstrates prediction consistency across augmentations
- **`plot_accuracy_f1_bar()`**: Comparison charts for model performance

---

## API Endpoints

### Health Check
```
GET /health
```
Returns: `{"status": "ok"}`

### Training Endpoints

#### 1. **Single Model Training**
```
POST /api/train
```

**Request Body:**
```json
{
  "train_dir": "data/brain_tumor_mri/train",
  "val_dir": "data/brain_tumor_mri/val",
  "epochs": 20,
  "batch_size": 16,
  "learning_rate": 0.001,
  "lambda_attention": 0.1,
  "lambda_consistency": 0.2,
  "image_size": 224,
  "num_workers": 2,
  "checkpoint_path": "artifacts/model.pt"
}
```

**Response:**
```json
{
  "message": "Training completed successfully.",
  "checkpoint_path": "artifacts/model.pt",
  "history": {
    "train_loss": [0.7382, 0.5241, ...],
    "val_accuracy": [0.6994, 0.7521, ...],
    ...
  }
}
```

#### 2. **Run 3-Model Experiment Suite**
```
POST /api/experiments/run
```

Trains three model variants in sequence:
1. **Baseline**: Standard CNN (λ_attention=0, λ_consistency=0)
2. **+Attention**: Adds attention regularization (λ_attention=0.1)
3. **+Consistency**: Full model with consistency loss (λ_consistency=0.2)

**Request Body:**
```json
{
  "train_dir": "data/brain_tumor_mri/train",
  "val_dir": "data/brain_tumor_mri/val",
  "epochs": 20,
  "batch_size": 16,
  "learning_rate": 0.001,
  "image_size": 224,
  "num_workers": 2,
  "output_dir": "artifacts/experiments"
}
```

**Response:**
```json
{
  "message": "All experiments completed successfully.",
  "output_dir": "artifacts/experiments",
  "results": [
    {
      "model": "Baseline",
      "checkpoint_path": "artifacts/experiments/baseline.pt",
      "accuracy": 0.8375,
      "precision": 0.8599,
      "recall": 0.8375,
      "f1_score": 0.8390,
      "roc_auc": 0.9499
    },
    ...
  ],
  "markdown_table": "| Model | Accuracy | ... |"
}
```

#### 3. **Repeated Experiments with Multiple Seeds**
```
POST /api/experiments/repeat
```

Runs experiments across multiple random seeds for statistical robustness.

**Request Body:**
```json
{
  "train_dir": "data/brain_tumor_mri/train",
  "val_dir": "data/brain_tumor_mri/val",
  "seeds": [42, 123, 999],
  "epochs": 20,
  "batch_size": 16,
  "learning_rate": 0.001,
  "lambda_attention": 0.1,
  "lambda_consistency": 0.2,
  "image_size": 224,
  "num_workers": 2,
  "output_dir": "artifacts/repeat_experiments",
  "visuals_dir": "artifacts/figures",
  "examples_per_comparison": 6
}
```

**Response:**
```json
{
  "message": "Repeated experiments and figures completed successfully.",
  "output_dir": "artifacts/repeat_experiments",
  "per_run_csv_path": "artifacts/repeat_experiments/per_run_metrics.csv",
  "aggregate_csv_path": "artifacts/repeat_experiments/aggregate_metrics.csv",
  "aggregate_markdown_table": "| Model | Accuracy (μ ± σ) | ... |",
  "aggregate_results": [
    {
      "model": "Baseline",
      "accuracy": "0.8375 ± 0.0042",
      ...
    }
  ],
  "bar_chart_path": "artifacts/figures/accuracy_f1_comparison.png",
  "attention_figure_paths": ["artifacts/figures/attention_examples/..."],
  "consistency_figure_paths": ["artifacts/figures/consistency_examples/..."]
}
```

### Inference Endpoints

#### **Predict with Attention Map**
```
POST /api/predict
```

Multipart form data request:

**Parameters:**
- `image` (file): MRI image file
- `checkpoint_path` (string): Path to model checkpoint (default: `artifacts/model.pt`)
- `image_size` (integer): Input image size (default: 224)
- `save_visuals` (boolean): Whether to save attention visualizations (default: false)
- `visuals_dir` (string): Directory for saved visualizations (default: `artifacts/visual_proof`)

**cURL Example:**
```bash
curl -X POST "http://localhost:8000/api/predict" \
  -F "image=@brain_tumor.png" \
  -F "checkpoint_path=artifacts/first_train/model.pt" \
  -F "image_size=224" \
  -F "save_visuals=true" \
  -F "visuals_dir=artifacts/visual_proof"
```

**Response:**
```json
{
  "predicted_index": 2,
  "confidence": 0.9234,
  "probabilities": [0.0321, 0.0445, 0.9234, 0.0001],
  "attention_map": [[0.1, 0.2, ...], ...],
  "saved_input_path": "artifacts/visual_proof/abc123_input.png",
  "saved_attention_path": "artifacts/visual_proof/abc123_attention.png"
}
```

---

## Data Model: Brain Tumor Classes

The model classifies into 4 tumor types:

| Index | Class | Description |
|-------|-------|-------------|
| 0 | Glioma | Most common malignant brain tumor |
| 1 | Meningioma | Tumor in meninges (protective layers) |
| 2 | No Tumor | Healthy brain scan |
| 3 | Pituitary | Pituitary gland tumor |

---

## Running the Backend

### 1. **Start the Server**
```powershell
# From project root
.\.venv\Scripts\activate
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Output:
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete
```

### 2. **Check API Documentation**
- **Interactive Docs**: http://127.0.0.1:8000/docs (Swagger UI)
- **Alternative Docs**: http://127.0.0.1:8000/redoc (ReDoc)

### 3. **Run Experiments** (in another terminal)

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
  -Body $body
```

---

## Project Status

### ✅ Completed
- ✓ API structure & endpoints
- ✓ Model architecture (AttentionTumorCNN)
- ✓ Training pipeline with custom losses
- ✓ Single training & inference endpoints
- ✓ 3-model experiment suite execution
- ✓ Metrics tracking & reporting
- ✓ Attention map generation

### 📊 Current Results
From single experiment run (`artifacts/experiments/metrics.md`):

| Model | Accuracy | Precision | Recall | F1 | ROC-AUC |
|-------|----------|-----------|--------|-----|---------|
| Baseline | 83.75% | 85.99% | 83.75% | 83.90% | 94.99% |
| +Attention | 85.31% | 86.15% | 85.31% | 84.87% | 94.85% |
| +Consistency | **87.31%** | **87.47%** | **87.31%** | **87.21%** | **96.34%** |

### 🚀 Next Steps
- [ ] Run repeated experiments with multiple seeds for confidence intervals
- [ ] Generate attention comparison visualizations
- [ ] Generate consistency proof figures
- [ ] Complete frontend integration for visualization display

---

## Key Features

### 🧠 Attention Mechanism
- **Grad-CAM inspired**: Class-specific weighted attention over feature maps
- **Trainable**: Integrated into loss function (compactness regularization)
- **Explainable**: Provides visual evidence for predictions

### 🔄 Consistency Loss
- Ensures model produces consistent predictions across augmented versions
- Improves generalization and robustness
- Demonstrated 3.5% accuracy boost over baseline

### 📈 Reproducibility
- Deterministic seed setting for all random sources
- Configurable experiments with parameter sweeps
- Automatic metric computation and export

---

## Dependencies

Key packages (see `requirements.txt`):
- **FastAPI**: Web framework
- **PyTorch**: Deep learning
- **Torchvision**: Computer vision utilities
- **scikit-learn**: Metrics computation
- **Pillow**: Image processing
- **Matplotlib**: Visualization
- **Uvicorn**: ASGI server

---

## Configuration

### Hyperparameters

```python
TrainConfig(
    train_dir="data/brain_tumor_mri/train",
    val_dir="data/brain_tumor_mri/val",
    epochs=20,                    # Training epochs
    batch_size=16,               # Batch size
    learning_rate=0.001,         # Learning rate
    lambda_attention=0.1,        # Attention loss weight
    lambda_consistency=0.2,      # Consistency loss weight
    image_size=224,              # Input image size
    num_workers=2,               # DataLoader workers
    checkpoint_path="artifacts/model.pt"
)
```

### Recommended Settings

- **Quick experiment**: `epochs=5`, `batch_size=32`
- **Standard run**: `epochs=20`, `batch_size=16`
- **Production**: `epochs=50`, `batch_size=8`, `lambda_attention=0.15`

---

## Troubleshooting

### Port Already in Use
```powershell
# Use different port
python -m uvicorn app.main:app --host 127.0.0.1 --port 8001
```

### CUDA Memory Issues
```powershell
# Use CPU
import os
os.environ['CUDA_VISIBLE_DEVICES'] = '-1'
```

### Dataset Not Found
- Ensure `data/brain_tumor_mri/train` and `data/brain_tumor_mri/val` exist
- Download using: `python scripts/download_kaggle_brain_tumor_dataset.py`

---

## File Structure Reference

After running experiments, you'll have:

```
artifacts/
├── first_train/
│   └── model.pt                    # Initial training checkpoint
├── experiments/
│   ├── baseline.pt                 # Baseline model
│   ├── attention.pt                # +Attention model
│   ├── full.pt                     # +Consistency model
│   ├── metrics.csv                 # Metrics table
│   └── metrics.md                  # Markdown table
└── repeat_experiments/
    ├── seed_42/
    │   ├── baseline.pt
    │   ├── attention.pt
    │   └── full.pt
    ├── per_run_metrics.csv         # Per-run results
    └── aggregate_metrics.csv       # Aggregate statistics
```

---

## License & Attribution

This backend implements attention-guided CNN for brain tumor classification with consistency constraints for improved model robustness.
