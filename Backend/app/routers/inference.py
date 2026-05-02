from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.schemas import PredictResponse
from app.services.inference import load_model, predict_with_attention, preprocess_image, save_visual_proof


router = APIRouter(tags=["inference"])


@router.post("/predict", response_model=PredictResponse)
async def predict_endpoint(
    image: UploadFile = File(...),
    checkpoint_path: str = Form(default="artifacts/model.pt"),
    image_size: int = Form(default=224),
    save_visuals: bool = Form(default=False),
    visuals_dir: str = Form(default="artifacts/visual_proof"),
) -> PredictResponse:
    try:
        image_bytes = await image.read()
        model = load_model(checkpoint_path)
        tensor, input_image = preprocess_image(image_bytes, image_size=image_size)
        pred_idx, conf, probs, attn = predict_with_attention(model, tensor)
        saved_input_path = None
        saved_attention_path = None
        if save_visuals:
            saved_input_path, saved_attention_path = save_visual_proof(input_image, attn, visuals_dir)
        return PredictResponse(
            predicted_index=pred_idx,
            confidence=conf,
            probabilities=probs,
            attention_map=attn,
            saved_input_path=saved_input_path,
            saved_attention_path=saved_attention_path,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
