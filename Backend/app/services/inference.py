from __future__ import annotations

from io import BytesIO
import os
from uuid import uuid4

import numpy as np
import torch
from PIL import Image
from torchvision import transforms

from app.models.network import AttentionTumorCNN


def load_model(checkpoint_path: str) -> AttentionTumorCNN:
    ckpt = torch.load(checkpoint_path, map_location="cpu")
    model = AttentionTumorCNN(num_classes=ckpt["num_classes"])
    model.load_state_dict(ckpt["state_dict"])
    model.eval()
    return model


def preprocess_image(image_bytes: bytes, image_size: int = 224) -> tuple[torch.Tensor, Image.Image]:
    image = Image.open(BytesIO(image_bytes)).convert("RGB")
    tfm = transforms.Compose(
        [
            transforms.Resize((image_size, image_size)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ]
    )
    return tfm(image).unsqueeze(0), image


def predict_with_attention(model: AttentionTumorCNN, tensor: torch.Tensor) -> tuple[int, float, list[float], list[list[float]]]:
    with torch.no_grad():
        logits, fmap = model(tensor)
        probs = torch.softmax(logits, dim=1)[0]
        pred_idx = int(torch.argmax(probs).item())
        conf = float(probs[pred_idx].item())
        attn = model.attention_map(fmap, logits, torch.tensor([pred_idx]))
        attn_np = attn.squeeze().cpu().numpy().tolist()
        return pred_idx, conf, probs.cpu().numpy().tolist(), attn_np


def save_visual_proof(input_image: Image.Image, attention_map: list[list[float]], output_dir: str) -> tuple[str, str]:
    os.makedirs(output_dir, exist_ok=True)
    uid = uuid4().hex
    input_path = os.path.join(output_dir, f"{uid}_input.png")
    attention_path = os.path.join(output_dir, f"{uid}_attention.png")

    input_image.save(input_path)
    attn_arr = np.array(attention_map, dtype=np.float32)
    attn_arr = np.clip(attn_arr * 255.0, 0, 255).astype(np.uint8)
    attn_img = Image.fromarray(attn_arr, mode="L").resize(input_image.size)
    attn_img.save(attention_path)

    return input_path, attention_path
