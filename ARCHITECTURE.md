# System Architecture & Data Flow

## System Components

```
┌─────────────────────────────────────────────────────────────────┐
│                     FRONTEND (React/TypeScript)                 │
│                      http://localhost:5173                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────────┐      ┌──────────────────┐                │
│  │   UploadPage     │──→   │  AnalysisPage    │                │
│  │ - File select    │      │ - Results display│                │
│  │ - Model choice   │      │ - Charts render  │                │
│  │ - Analysis call  │      │ - Report shown   │                │
│  └──────────────────┘      └──────────────────┘                │
│         ↓                                                         │
│  ┌──────────────────────────────────────┐                       │
│  │   Frontend/src/lib/api.ts            │                       │
│  │ ┌────────────────────────────────┐   │                       │
│  │ │ analyzeImage(file, modelType)  │ ──┼────┐                 │
│  │ │ - FormData creation            │   │    │                 │
│  │ │ - HTTP POST request            │   │    │                 │
│  │ │ - Response parsing             │   │    │                 │
│  │ └────────────────────────────────┘   │    │                 │
│  └──────────────────────────────────────┘    │                 │
│                                                │                 │
│  ┌──────────────────────────────────┐         │                 │
│  │ Frontend/src/lib/hooks.ts        │         │                 │
│  │ ┌────────────────────────────┐   │         │                 │
│  │ │ useImageAnalysis()         │ ──┼─────────┘                 │
│  │ │ - State management         │   │                           │
│  │ │ - Progress tracking        │   │                           │
│  │ │ - Error handling           │   │                           │
│  │ └────────────────────────────┘   │                           │
│  └──────────────────────────────────┘                           │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
                           │
         HTTPS/HTTP POST   │
         Content-Type:     │
         multipart/form    │
                           ↓
┌─────────────────────────────────────────────────────────────────┐
│                    BACKEND (FastAPI/Python)                     │
│                      http://localhost:8000                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────────────────────────────┐                       │
│  │   app/routers/inference.py           │                       │
│  │ ┌──────────────────────────────┐     │                       │
│  │ │ POST /api/predict            │     │                       │
│  │ │ - Receive FormData           │     │                       │
│  │ │ - Extract image & checkpoint │     │                       │
│  │ │ - Orchestrate pipeline       │     │                       │
│  │ │ - Return AnalysisResult      │     │                       │
│  │ └──────────────────────────────┘     │                       │
│  └──────────┬───────────────────────────┘                       │
│             ↓                                                    │
│  ┌──────────────────────────────────────┐                       │
│  │   app/services/inference.py          │                       │
│  │ ┌──────────────────────────────┐     │                       │
│  │ │ load_model()                 │ ←──┼─ Load from checkpoint  │
│  │ │ preprocess_image()           │    │                       │
│  │ │ predict_with_attention()     │    │                       │
│  │ │ generate_attention_heatmap() │    │                       │
│  │ │ generate_analysis_details()  │    │                       │
│  │ │ encode_image_to_base64()     │    │                       │
│  │ └──────────────────────────────┘     │                       │
│  └──────────────────────────────────────┘                       │
│             ↓                                                    │
│  ┌──────────────────────────────────────┐                       │
│  │   app/schemas.py                     │                       │
│  │ ┌──────────────────────────────┐     │                       │
│  │ │ PredictResponse:             │     │                       │
│  │ │ - Core predictions           │     │                       │
│  │ │ - Clinical analysis          │     │                       │
│  │ │ - Visual data (base64)       │     │                       │
│  │ │ - Chart data                 │     │                       │
│  │ │ - Metadata                   │     │                       │
│  │ └──────────────────────────────┘     │                       │
│  └──────────────────────────────────────┘                       │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
                           ↑
         JSON Response      │
         with full          │
         AnalysisResult     │
                           │
┌─────────────────────────────────────────────────────────────────┐
│                        DATABASE                                  │
│ Models & Artifacts (loaded from disk):                          │
│ - artifacts/model.pt                                            │
│ - artifacts/repeat_experiments/seed_42/*.pt                    │
│ - Data preprocessing & caching                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Request-Response Cycle

### Step 1: User Upload
```
Frontend: UploadPage.tsx
┌─────────────────────────┐
│ User Action:            │
│ • Drag image            │
│ • Select model          │
│ • Click Analyze         │
└────────────┬────────────┘
             ↓
analyzeImage(file, "auto")
```

### Step 2: Frontend API Call
```
Frontend: src/lib/api.ts
┌─────────────────────────────────────────────────┐
│ FormData {                                      │
│   image: File,                                  │
│   checkpoint_path: "artifacts/model.pt",        │
│   image_size: 224,                              │
│   save_visuals: true                            │
│ }                                               │
└─────────────┬───────────────────────────────────┘
              ↓
POST http://localhost:8000/api/predict
```

### Step 3: Backend Processing
```
Backend: app/routers/inference.py
┌──────────────────────────────────────┐
│ 1. Receive request                   │
│ 2. Load model checkpoint              │
│ 3. Preprocess image (224×224)         │
│ 4. Run neural network inference       │
│ 5. Get attention map                  │
│ 6. Generate analysis details          │
│ 7. Create visualizations              │
│ 8. Encode images to base64            │
│ 9. Build AnalysisResult               │
│ 10. Return JSON response              │
└──────────┬───────────────────────────┘
           ↓
JSON AnalysisResult
```

### Step 4: Response Processing
```
Frontend: AnalysisPage.tsx
┌─────────────────────────────────────────┐
│ Received AnalysisResult {               │
│   predicted_index: 0,                   │
│   prediction: "Glioma",                 │
│   confidence: 0.92,                     │
│   probabilities: [0.92, 0.05, ...],     │
│   riskLevel: "High",                    │
│   severity: "Critical",                 │
│   originalImageData: "data:image/...",  │
│   heatmapImageData: "data:image/...",   │
│   visualizationData: { ... },           │
│   detailedReport: "...",                │
│   timestamp: "2024-05-04 10:30:45",     │
│   processing_time_ms: 1250              │
│ }                                       │
└─────────────┬──────────────────────────┘
              ↓
          Display Results
```

### Step 5: Render Results
```
AnalysisPage Components:
┌──────────────────────────────────────┐
│ • Tumor Detection Status              │
│   • Risk Icon (Red/Orange/Green)      │
│   • Confidence Badge                  │
│ • Image Display                       │
│   • Original MRI scan (from base64)   │
│   • Attention heatmap (from base64)   │
│ • Clinical Details                    │
│   • Tumor type                        │
│   • Risk level                        │
│   • Severity                          │
│   • Size estimation                   │
│ • Visualization Charts                │
│   • VisualizationCharts component:    │
│     • Pie: confidence distribution    │
│     • Bar: class probabilities        │
│ • Detailed Report                     │
│   • Full clinical summary             │
│ • Metadata                            │
│   • Processing time                   │
│   • Analysis timestamp                │
│   • Model used                        │
└──────────────────────────────────────┘
```

---

## Data Models

### Request (Frontend → Backend)
```typescript
FormData {
  image: File,                          // MRI scan image
  checkpoint_path: string,              // Model path
  image_size: number (default: 224),    // Input size
  save_visuals: boolean (default: true) // Save outputs
}
```

### Response (Backend → Frontend)
```typescript
AnalysisResult {
  // Core Prediction
  predicted_index: number,              // 0-3
  prediction: string,                   // "Glioma" | "Meningioma" | ...
  confidence: number,                   // 0.0 - 1.0
  probabilities: number[],              // [p0, p1, p2, p3]
  class_names: string[],                // Class labels

  // Clinical Analysis
  tumorType?: string,                   // Type if detected
  riskLevel: string,                    // "High" | "Medium" | "Low"
  severity: string,                     // "Critical" | "Moderate" | ...
  size: string,                         // "Small" | "Medium" | "Large"
  region: string,                       // Brain region
  locationDetails: LocationDetails,     // Detailed location

  // Visual Data (Base64)
  originalImageData: string,            // "data:image/png;base64,..."
  heatmapImageData: string,             // "data:image/png;base64,..."
  attention_map: number[][],            // 2D array [0-1]

  // Chart Data
  visualizationData: {
    confidence_distribution: {
      tumor: number,                    // Percentage
      healthy: number                   // Percentage
    },
    class_probabilities: {
      glioma: number,
      meningioma: number,
      no_tumor: number,
      pituitary: number
    },
    attention_heatmap: number[][]
  },

  // Report
  detailedReport: string,               // Clinical summary

  // Metadata
  model_name: string,
  timestamp: string,                    // "2024-05-04 10:30:45"
  processing_time_ms: number            // milliseconds
}
```

---

## Model Selection Flow

```
User Selection       Checkpoint Path                 Backend Loading
───────────────────────────────────────────────────────────────────

Auto                 artifacts/model.pt              ← Latest model
    ↓                            ↓
Select Model    →    Map to path    →    load_model(path)
    ↓                            ↓                ↓
Baseline             artifacts/repeat_          Load weights
                     experiments/seed_42/        Create inference
                     baseline.pt                 Return predictions
    ↓                            ↓
Attention            artifacts/repeat_
                     experiments/seed_42/
                     attention.pt
```

---

## Error Flow

```
Frontend Error                Backend Error
──────────────────────────────────────────

User uploads               File validation
non-image file       →     Model loading
                          Memory issues
    ↓                           ↓
analyzeImage()      →  raise HTTPException(500)
    ↓                           ↓
try/catch           →  {"detail": "error message"}
    ↓                           ↓
Show error alert    ←    Parse error response
Allow retry              Display user-friendly message
```

---

## Performance Considerations

### Request Size
- Image: Typically 1-5 MB (depending on resolution)
- Request body: 1-5 MB
- Processing time: 1-3 seconds on CPU

### Response Size
- Base64 images: +30-50% larger than binary
- Complete response: 2-8 MB
- No additional HTTP roundtrips needed

### Optimization Tips
1. ✅ Single API call returns everything (no extra requests)
2. ✅ Base64 encoding reduces round trips
3. ✅ Use model checkpoints (not retraining)
4. ✅ Image size capped at 224×224 internally

---

## Technology Stack

```
Frontend Stack                Backend Stack
─────────────────────────────────────────

React 18                      Python 3.11+
TypeScript                    FastAPI
Vite                          PyTorch
Framer Motion (animations)    NumPy
Chart.js (visualizations)     Pillow (image processing)
Lucide Icons (UI)             scikit-learn
Tailwind CSS (styling)        torchvision
React Router (navigation)     
```

---

## Deployment Considerations

### Development
```
Frontend:  npm run dev      → http://localhost:5173
Backend:   uvicorn reload   → http://localhost:8000
CORS:      All origins allowed (localhost)
```

### Production
```
Frontend:  npm run build    → Static files
Backend:   gunicorn/uvicorn → http://your-domain.com
CORS:      Restrict to frontend domain
Env:       Update VITE_API_URL
```

---

This architecture ensures:
✅ Type safety across stack  
✅ Single API call per analysis  
✅ Rich response data  
✅ Clear separation of concerns  
✅ Easy to test and debug  
✅ Scalable and maintainable  
