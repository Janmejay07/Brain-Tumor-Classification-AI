from __future__ import annotations

from io import BytesIO
import base64
import os
from uuid import uuid4
from datetime import datetime

import matplotlib.cm as cm
import numpy as np
import torch
from PIL import Image, ImageFilter
from torchvision import transforms

from app.models.network import AttentionTumorCNN


def resolve_checkpoint_path(checkpoint_path: str) -> str:
    """Resolve legacy checkpoint names to the trained artifact that exists on disk."""
    path_aliases = {
        "artifacts/model.pt": "artifacts/experiments/full.pt",
        "artifacts/first_train/model.pt": "artifacts/experiments/full.pt",
        "artifacts/repeat_experiments/seed_42/baseline.pt": "artifacts/experiments/baseline.pt",
        "artifacts/repeat_experiments/seed_42/attention.pt": "artifacts/experiments/attention.pt",
        "artifacts/full.pt": "artifacts/experiments/full.pt",
        "artifacts/baseline.pt": "artifacts/experiments/baseline.pt",
        "artifacts/attention.pt": "artifacts/experiments/attention.pt",
    }

    resolved_path = path_aliases.get(checkpoint_path, checkpoint_path)
    if os.path.exists(resolved_path):
        return resolved_path
    if os.path.exists(checkpoint_path):
        return checkpoint_path
    raise FileNotFoundError(f"No such file or directory: '{checkpoint_path}'")


def load_model(checkpoint_path: str) -> AttentionTumorCNN:
    checkpoint_path = resolve_checkpoint_path(checkpoint_path)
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


def encode_image_to_base64(image: Image.Image | str) -> str:
    """Encode image to base64 string."""
    if isinstance(image, str):
        # If it's a file path, load the image
        with open(image, "rb") as f:
            return base64.b64encode(f.read()).decode("utf-8")
    else:
        # If it's a PIL Image
        buffered = BytesIO()
        image.save(buffered, format="PNG")
        return base64.b64encode(buffered.getvalue()).decode("utf-8")


def generate_attention_heatmap_image(attention_map: list[list[float]], original_image: Image.Image, tumor_detected: bool = False) -> Image.Image:
    """
    Generate a focused attention heatmap overlay for better tumor localization.

    Args:
        attention_map: 2D attention heatmap
        original_image: Original MRI image for resizing and overlay
        tumor_detected: If True, use a warmer tumor-focused colormap; otherwise use a cooler colormap.
    """
    attn_arr = np.array(attention_map, dtype=np.float32)
    attn_arr = attn_arr - np.min(attn_arr)
    if np.max(attn_arr) > 0:
        attn_arr = attn_arr / np.max(attn_arr)

    # Resize attention map to original image resolution.
    attn_img = Image.fromarray((attn_arr * 255).astype(np.uint8), mode="L")
    attn_img = attn_img.resize(original_image.size, resample=Image.BILINEAR)
    attn_img = attn_img.filter(ImageFilter.GaussianBlur(radius=4))

    attn_norm = np.array(attn_img, dtype=np.float32) / 255.0

    # Focus only on the strongest tumor region, suppressing edge noise.
    threshold = np.percentile(attn_norm, 92)
    mask = np.clip((attn_norm - threshold) / (1.0 - threshold + 1e-8), 0.0, 1.0)
    mask = np.power(mask, 1.2)

    colormap = cm.get_cmap("inferno" if tumor_detected else "magma")
    heatmap_rgb = (colormap(attn_norm)[:, :, :3] * 255).astype(np.uint8)
    heatmap_image = Image.fromarray(heatmap_rgb, mode="RGB")

    # Blend only the strongest heatmap areas into the original image.
    orig_rgb = np.array(original_image.convert("RGB"), dtype=np.float32)
    heat_rgb = np.array(heatmap_image, dtype=np.float32)
    alpha = np.expand_dims(mask * 0.9, axis=2)
    blended = (heat_rgb * alpha + orig_rgb * (1.0 - alpha)).astype(np.uint8)

    return Image.fromarray(blended)


def analyze_attention_map(attention_map: list[list[float]], image_size: int = 224) -> tuple[str, str]:
    """
    Analyze attention heatmap to estimate tumor region and size.
    
    Args:
        attention_map: 2D attention heatmap (224x224)
        image_size: Size of the heatmap
    
    Returns:
        (region, size) - Estimated region location and tumor size
    """
    attn_arr = np.array(attention_map, dtype=np.float32)
    
    # Find pixels above 50% of max attention
    max_attn = np.max(attn_arr)
    if max_attn < 0.01:  # No significant attention
        return "N/A", "N/A"
    
    threshold = max_attn * 0.5
    significant_pixels = np.where(attn_arr > threshold)
    
    if len(significant_pixels[0]) == 0:
        return "N/A", "N/A"
    
    # Calculate bounding box
    min_row, max_row = np.min(significant_pixels[0]), np.max(significant_pixels[0])
    min_col, max_col = np.min(significant_pixels[1]), np.max(significant_pixels[1])
    
    height = max_row - min_row
    width = max_col - min_col
    
    # Estimate size in relative terms
    area_pixels = height * width
    area_ratio = area_pixels / (image_size * image_size)
    
    if area_ratio < 0.02:
        size = "Small (<1cm)"
    elif area_ratio < 0.08:
        size = "Medium (1-3cm)"
    else:
        size = "Large (>3cm)"
    
    # Estimate region based on heatmap center location
    center_row = (min_row + max_row) / 2
    center_col = (min_col + max_col) / 2
    
    # Normalize to 0-1 range
    norm_row = center_row / image_size
    norm_col = center_col / image_size
    
    # Determine region (anterior/posterior, left/right, superior/inferior)
    row_region = "Superior" if norm_row < 0.33 else "Middle" if norm_row < 0.67 else "Inferior"
    col_region = "Left" if norm_col < 0.33 else "Central" if norm_col < 0.67 else "Right"
    
    region = f"{row_region}-{col_region}"
    
    return region, size


def generate_analysis_details(
    pred_idx: int, 
    probs: list[float],
    confidence: float,
    attention_map: list[list[float]] | None = None,
) -> tuple[str, str, str, str, str, str]:
    """Generate detailed analysis text based on prediction."""
    class_names = ["Glioma", "Meningioma", "No Tumor", "Pituitary"]
    pred_name = class_names[pred_idx]
    
    # Determine if tumor present
    tumor_present = pred_idx != 2  # 2 = No Tumor
    
    # Risk level assessment
    if not tumor_present:
        risk_level = "Low"
        severity = "Minimal"
    elif confidence > 0.85:
        risk_level = "High" if tumor_present else "Low"
        severity = "Critical" if tumor_present else "Minimal"
    elif confidence > 0.7:
        risk_level = "Medium"
        severity = "Moderate"
    else:
        risk_level = "Low"
        severity = "Mild"
    
    # Estimate size and region from attention map (if available and tumor detected)
    if tumor_present and attention_map is not None:
        region, size = analyze_attention_map(attention_map)
    else:
        size = "N/A"
        region = "N/A"
    
    # Tumor type mapping
    tumor_type = pred_name if tumor_present else None
    
    # Generate detailed report
    if tumor_present:
        report = f"""
TUMOR DETECTION REPORT
======================
Detected Tumor Type: {pred_name}
Confidence Level: {confidence:.1%}
Risk Assessment: {risk_level}
Severity: {severity}
Estimated Size: {size}

RECOMMENDATION:
Immediate medical consultation is recommended for further evaluation and treatment planning.
"""
    else:
        report = f"""
ANALYSIS REPORT
===============
No tumor detected in the provided MRI scan.
Confidence Level: {confidence:.1%}

RECOMMENDATION:
Continue with regular follow-up examinations as per medical protocol.
"""
    
    return pred_name, risk_level, severity, size, region, report
