# Frontend-Backend Integration Guide

## Overview
This document describes the alignment between the frontend and backend for the Brain Tumor Classification system.

## Architecture

### Backend API Endpoint: `/api/predict`
**Method:** POST  
**Content-Type:** multipart/form-data

#### Request Parameters
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| image | File | - | MRI image to analyze |
| checkpoint_path | string | `artifacts/model.pt` | Path to model checkpoint |
| image_size | int | 224 | Input image size |
| save_visuals | bool | false | Save visual proof images |
| visuals_dir | string | `artifacts/visual_proof` | Output directory for visuals |

#### Response Schema
```json
{
  "predicted_index": 0,
  "prediction": "Glioma",
  "confidence": 0.92,
  "probabilities": [0.92, 0.05, 0.02, 0.01],
  "class_names": ["Glioma", "Meningioma", "No Tumor", "Pituitary"],
  
  "tumorType": "Glioma",
  "riskLevel": "High",
  "severity": "Critical",
  "size": "Large (>3cm)",
  "region": "Unknown",
  "locationDetails": {
    "laterality": "Central",
    "depth": null
  },
  
  "attention_map": [[...], [...], ...],
  "originalImageData": "data:image/png;base64,...",
  "heatmapImageData": "data:image/png;base64,...",
  
  "detailedReport": "TUMOR DETECTION REPORT...",
  "visualizationData": {
    "confidence_distribution": {
      "tumor": 92.0,
      "healthy": 8.0
    },
    "class_probabilities": {
      "glioma": 92.0,
      "meningioma": 5.0,
      "no_tumor": 2.0,
      "pituitary": 1.0
    },
    "attention_heatmap": [[...], [...], ...]
  },
  "metrics": {},
  "model_name": "Attention-Guided Brain Tumor CNN",
  "timestamp": "2024-05-04 10:30:45",
  "processing_time_ms": 1250.0
}
```

## Frontend Implementation

### API Module: `src/lib/api.ts`
Central hub for all API communication with type-safe interfaces.

**Key Functions:**
- `analyzeImage(file: File, modelType: string): Promise<AnalysisResult>` - Main analysis endpoint
- `checkApiHealth(): Promise<boolean>` - Health check
- `getAvailableModels()` - List available model options

**Environment Variables:**
```
VITE_API_URL=http://localhost:8000  # Backend base URL
```

### Data Flow

```
UploadPage
    ↓
    └─→ User selects image
        └─→ handleAnalyze()
            └─→ analyzeImage(file, selectedModel)
                └─→ POST /api/predict
                    └─→ AnalysisPage
                        └─→ Display results
                        └─→ VisualizationCharts
```

### Component Integration

#### UploadPage.tsx
- Accepts image file upload
- Model selection (auto, baseline, attention)
- Calls `analyzeImage()` from API module
- Navigates to AnalysisPage with results

#### AnalysisPage.tsx
- Displays prediction results
- Shows detailed analysis
- Renders attention heatmap
- Displays tumor classification and risk assessment

#### VisualizationCharts.tsx
- Pie chart: Confidence distribution
- Bar chart: Class probabilities
- Uses data from `visualizationData` response

## Alignment Features

### 1. Image Analysis
- **Backend:** Preprocesses MRI images (224x224, normalized)
- **Frontend:** Displays original preview before upload
- **Transfer:** Base64-encoded images in response for gallery display

### 2. Tumor Classification
- **Backend:** 4-class prediction (Glioma, Meningioma, No Tumor, Pituitary)
- **Frontend:** Maps predictions to detailed clinical information
- **Mapping:**
  - Index 0 → Glioma
  - Index 1 → Meningioma
  - Index 2 → No Tumor
  - Index 3 → Pituitary

### 3. Attention Visualization
- **Backend:** Generates CAM-based attention map
- **Frontend:** Renders colored heatmap overlay
- **Format:** 2D list normalized to [0, 1]

### 4. Risk Assessment
- **Backend:** Calculates risk level based on:
  - Tumor presence (predicted_index ≠ 2)
  - Confidence score
  - Tumor type
- **Frontend:** Displays risk level with color coding
  - High → Red
  - Medium → Orange
  - Low → Green

### 5. Visualization Data
- **Backend:** Provides structured data for charts
  - `confidence_distribution`: Tumor vs Healthy percentages
  - `class_probabilities`: Per-class confidence scores
  - `attention_heatmap`: 2D attention map
- **Frontend:** Renders using Chart.js
  - Pie chart for binary classification
  - Bar chart for multi-class probabilities

## Setup Instructions

### Backend Setup
```bash
cd Backend
pip install -r requirements.txt
python -m uvicorn app.main:app --reload
# Server runs on http://localhost:8000
```

### Frontend Setup
```bash
cd Frontend
npm install
cp .env.example .env.local
npm run dev
# Frontend runs on http://localhost:5173
```

### CORS Configuration
Backend allows requests from:
- `http://localhost:5173` (dev frontend)
- `http://127.0.0.1:5173` (dev alternative)

Update `Backend/app/main.py` for production deployment.

## Model Selection

### Auto Model (Default)
- Path: `artifacts/model.pt`
- Best for: General use, latest training
- Expected location: Backend root directory

### Baseline Model
- Path: `artifacts/repeat_experiments/seed_42/baseline.pt`
- Training: Without attention mechanism
- Used for: Comparison studies

### Attention Model
- Path: `artifacts/repeat_experiments/seed_42/attention.pt`
- Training: With attention mechanism
- Used for: Enhanced interpretability

## Error Handling

### Frontend Validation
- File type check: Image files only
- File size warning: Recommended max 10MB
- API response errors: Graceful error messages

### Backend Validation
- Model checkpoint validation
- Image preprocessing safety
- CUDA/CPU device fallback

## Performance Considerations

1. **Image Size:** 224x224 balanced for speed/accuracy
2. **Processing Time:** Typical 1-3 seconds on CPU
3. **Batch Processing:** Not yet supported (single image at a time)
4. **Caching:** Models loaded once per request

## Testing the Integration

### 1. Health Check
```bash
curl http://localhost:8000/health
```

### 2. Test Prediction
```bash
curl -X POST http://localhost:8000/api/predict \
  -F "image=@test_image.jpg" \
  -F "checkpoint_path=artifacts/model.pt"
```

### 3. Frontend Integration Test
1. Navigate to http://localhost:5173
2. Go to Upload page
3. Select a test MRI image
4. Choose model and click "Analyze"
5. Verify results display in Analysis page

## Future Enhancements

- [ ] Batch processing support
- [ ] Real-time inference progress tracking
- [ ] Model comparison side-by-side
- [ ] Historical analysis tracking
- [ ] Export detailed reports (PDF)
- [ ] Multi-language support
- [ ] Advanced segmentation visualization
