from fastapi import APIRouter, File, Form, HTTPException, UploadFile
import time

from app.schemas import PredictResponse, LocationDetails, VisualizationData, Metrics
from app.services.inference import (
    load_model,
    predict_with_attention,
    preprocess_image,
    save_visual_proof,
    encode_image_to_base64,
    generate_attention_heatmap_image,
    generate_analysis_details,
)


router = APIRouter(tags=["inference"])

# Class names for the 4-class tumor classification
CLASS_NAMES = ["Glioma", "Meningioma", "No Tumor", "Pituitary"]


@router.post("/predict", response_model=PredictResponse)
async def predict_endpoint(
    image: UploadFile = File(...),
    checkpoint_path: str = Form(default="artifacts/full.pt"),
    image_size: int = Form(default=224),
    save_visuals: bool = Form(default=False),
    visuals_dir: str = Form(default="artifacts/visual_proof"),
) -> PredictResponse:
    try:
        start_time = time.time()
        
        image_bytes = await image.read()
        model = load_model(checkpoint_path)
        tensor, input_image = preprocess_image(image_bytes, image_size=image_size)
        pred_idx, conf, probs, attn = predict_with_attention(model, tensor)
        
        # Save visual proof if requested
        saved_input_path = None
        saved_attention_path = None
        if save_visuals:
            saved_input_path, saved_attention_path = save_visual_proof(input_image, attn, visuals_dir)
        
        # Generate enriched analysis
        pred_name, risk_level, severity, size, region, detailed_report = generate_analysis_details(pred_idx, probs, conf, attn)
        
        # Generate heatmap image (pass pred_idx to color appropriately)
        heatmap_img = generate_attention_heatmap_image(attn, input_image, tumor_detected=(pred_idx != 2))
        
        # Encode images to base64 for frontend
        original_img_b64 = encode_image_to_base64(input_image)
        heatmap_b64 = encode_image_to_base64(heatmap_img)
        
        # Generate visualization data
        visualization_data = VisualizationData(
            confidence_distribution={
                "tumor": conf * 100 if pred_idx != 2 else (1 - conf) * 100,
                "healthy": (1 - conf) * 100 if pred_idx != 2 else conf * 100,
            },
            class_probabilities={
                "glioma": probs[0] * 100,
                "meningioma": probs[1] * 100,
                "no_tumor": probs[2] * 100,
                "pituitary": probs[3] * 100,
            },
            attention_heatmap=attn,
        )
        
        processing_time = (time.time() - start_time) * 1000  # Convert to milliseconds
        
        return PredictResponse(
            predicted_index=pred_idx,
            prediction=pred_name,
            confidence=conf,
            probabilities=probs,
            class_names=CLASS_NAMES,
            tumorType=pred_name if pred_idx != 2 else None,
            riskLevel=risk_level,
            severity=severity,
            size=size,
            region=region,
            locationDetails=LocationDetails(laterality="Central"),
            attention_map=attn,
            saved_input_path=saved_input_path,
            saved_attention_path=saved_attention_path,
            originalImageData=f"data:image/png;base64,{original_img_b64}",
            heatmapImageData=f"data:image/png;base64,{heatmap_b64}",
            detailedReport=detailed_report,
            visualizationData=visualization_data,
            metrics=Metrics(),
            model_name="Attention-Guided Brain Tumor CNN",
            timestamp=time.strftime("%Y-%m-%d %H:%M:%S"),
            processing_time_ms=processing_time,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
