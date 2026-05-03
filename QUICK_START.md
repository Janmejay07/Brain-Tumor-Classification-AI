# Quick Start Guide: Frontend-Backend Integration

## One-Command Setup

### Backend Setup
```bash
cd Backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```
✅ Backend runs on: **http://localhost:8000**

### Frontend Setup
```bash
cd Frontend
npm install
npm run dev
```
✅ Frontend runs on: **http://localhost:5173**

## What's Now Connected

### Image Analysis Pipeline
```
Upload MRI Image (Frontend)
    ↓
Select Model (Baseline/Attention/Latest)
    ↓
Click "Analyze"
    ↓
Backend processes with attention mechanism
    ↓
Returns complete analysis with:
    • Tumor classification (Glioma/Meningioma/No Tumor/Pituitary)
    • Risk assessment (Low/Medium/High)
    • Confidence scores and probabilities
    • Attention heatmap visualization
    • Detailed clinical report
    • Interactive charts
```

## Key Endpoints

### Health Check
```bash
curl http://localhost:8000/health
# Response: {"status":"ok"}
```

### Prediction (What Frontend Uses)
```bash
curl -X POST http://localhost:8000/api/predict \
  -F "image=@your_mri_image.jpg" \
  -F "checkpoint_path=artifacts/model.pt" \
  -F "image_size=224"
```

## Understanding the Response

When you upload an image, you get back:

### Core Results
- **predicted_index**: Class index (0=Glioma, 1=Meningioma, 2=No Tumor, 3=Pituitary)
- **prediction**: Class name
- **confidence**: Certainty score (0-1)
- **probabilities**: Scores for all 4 classes

### Clinical Analysis
- **tumorType**: Type of tumor (if detected)
- **riskLevel**: High/Medium/Low assessment
- **severity**: Critical/Moderate/Mild/Minimal
- **size**: Small (<1cm) / Medium (1-3cm) / Large (>3cm)
- **locationDetails**: Brain region information

### Visualizations
- **originalImageData**: Base64 MRI scan image
- **heatmapImageData**: Attention overlay (colored red-blue)
- **visualizationData**: Chart data
  - Confidence distribution (pie chart)
  - Class probabilities (bar chart)

### Report
- **detailedReport**: Full clinical summary
- **timestamp**: When analysis was performed
- **processing_time_ms**: How long it took

## Frontend Components

### UploadPage
- Drag-and-drop image upload
- Model selection radio buttons
- Progress tracking
- Error handling

### AnalysisPage
- Displays original MRI image
- Shows attention heatmap overlay
- Lists all prediction details
- Renders interactive charts
- Displays risk assessment with color coding
- Shows detailed clinical report

### VisualizationCharts
- **Pie Chart**: Confidence distribution
- **Bar Chart**: Per-class probability scores

## Environment Configuration

Edit `Frontend/.env.local`:
```
VITE_API_URL=http://localhost:8000
```

For production, update to your server URL:
```
VITE_API_URL=https://your-api-domain.com
```

## Model Selection Guide

### Latest Trained Model (Default)
- Best for: General inference
- Path: `artifacts/model.pt`
- Recommended: Yes

### Baseline Model
- Best for: Performance comparison
- Path: `artifacts/repeat_experiments/seed_42/baseline.pt`
- Features: No attention mechanism

### Attention Model
- Best for: Interpretability
- Path: `artifacts/repeat_experiments/seed_42/attention.pt`
- Features: With attention visualization

## Testing Checklist

- [ ] Backend starts without errors
- [ ] Frontend starts without errors
- [ ] Can upload an image
- [ ] Model selection works
- [ ] Analysis completes successfully
- [ ] Results display in Analysis page
- [ ] Images render correctly
- [ ] Charts display data
- [ ] Risk assessment is visible
- [ ] Detailed report is readable

## Common Issues & Solutions

### "Cannot connect to backend"
- ✓ Check backend is running on port 8000
- ✓ Verify `VITE_API_URL` in `.env.local`
- ✓ Clear browser cache

### "Image not displaying"
- ✓ Check images are base64-encoded
- ✓ Verify image data format: `data:image/png;base64,...`

### "Charts not rendering"
- ✓ Run `npm install chart.js react-chartjs-2`
- ✓ Check `visualizationData` in API response

### "Model file not found"
- ✓ Verify checkpoint path exists
- ✓ Run training script to generate models
- ✓ Check file permissions

## Architecture Overview

```
Frontend (React/TypeScript)
    ↓
Frontend/src/lib/api.ts (API Module)
    ├─ analyzeImage()
    ├─ checkApiHealth()
    └─ getAvailableModels()
    ↓
HTTP POST /api/predict (FormData: image + checkpoint)
    ↓
Backend (FastAPI/Python)
    ├─ Load model from checkpoint
    ├─ Preprocess image (224×224, normalized)
    ├─ Run prediction with attention
    ├─ Generate analysis (risk, severity, size)
    ├─ Encode images to base64
    ├─ Create visualization data
    └─ Return AnalysisResult (JSON)
    ↓
Frontend Components
    ├─ UploadPage (handles upload)
    ├─ AnalysisPage (displays results)
    └─ VisualizationCharts (renders charts)
```

## Data Types (TypeScript)

Key interfaces in `Frontend/src/lib/api.ts`:

```typescript
interface AnalysisResult {
  // Predictions
  predicted_index: number
  prediction: string
  confidence: number
  probabilities: number[]
  
  // Analysis
  tumorType?: string
  riskLevel: string
  severity: string
  size: string
  
  // Visuals
  attention_map: number[][]
  originalImageData: string  // base64
  heatmapImageData: string   // base64
  
  // Charts
  visualizationData: VisualizationData
  
  // Metadata
  timestamp: string
  processing_time_ms: number
}
```

## Next Steps

1. **Download dataset** (if not done):
   ```bash
   cd Backend
   source venv/bin/activate
   python scripts/download_kaggle_brain_tumor_dataset.py
   ```

2. **Train a model** (if needed):
   ```bash
   python scripts/run_kaggle_research_pipeline.py
   ```

3. **Start both services**:
   - Terminal 1: `cd Backend && source venv/bin/activate && python -m uvicorn app.main:app --reload`
   - Terminal 2: `cd Frontend && npm run dev`

4. **Open browser**: http://localhost:5173

5. **Test the system**: Upload an MRI image and verify all components work

## Support

For detailed information, see:
- `INTEGRATION_GUIDE.md` - Complete technical guide
- `INTEGRATION_SUMMARY.md` - Detailed change log
- `PROJECT_STRUCTURE.md` - Project organization

---

**Happy analyzing! 🧠**
