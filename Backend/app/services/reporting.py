from __future__ import annotations

import os
import random

import matplotlib.pyplot as plt
import numpy as np
import torch
from PIL import Image
from torchvision import transforms
from torchvision.transforms import functional as TF

from app.models.network import AttentionTumorCNN
from app.services.inference import load_model, preprocess_image, predict_with_attention


def _mean_std(values: list[float]) -> tuple[float, float]:
    if len(values) <= 1:
        return float(np.mean(values)), 0.0
    return float(np.mean(values)), float(np.std(values, ddof=1))


def plot_accuracy_f1_bar(aggregate_rows: list[dict], output_path: str) -> str:
    models = [row["model"] for row in aggregate_rows]
    acc_means = [row["accuracy_mean"] for row in aggregate_rows]
    acc_stds = [row["accuracy_std"] for row in aggregate_rows]
    f1_means = [row["f1_mean"] for row in aggregate_rows]
    f1_stds = [row["f1_std"] for row in aggregate_rows]

    x = np.arange(len(models))
    width = 0.35
    fig, ax = plt.subplots(figsize=(8, 5))
    ax.bar(x - width / 2, acc_means, width, yerr=acc_stds, capsize=5, label="Accuracy")
    ax.bar(x + width / 2, f1_means, width, yerr=f1_stds, capsize=5, label="F1-score")
    ax.set_xticks(x)
    ax.set_xticklabels(models)
    ax.set_ylim(0.0, 1.0)
    ax.set_ylabel("Score")
    ax.set_title("Model Comparison: Accuracy and F1")
    ax.legend()
    ax.grid(axis="y", alpha=0.3)
    os.makedirs(os.path.dirname(output_path) or ".", exist_ok=True)
    fig.tight_layout()
    fig.savefig(output_path, dpi=220)
    plt.close(fig)
    return output_path


def _collect_sample_images(val_dir: str, n: int) -> list[str]:
    image_paths: list[str] = []
    for root, _, files in os.walk(val_dir):
        for f in files:
            lower = f.lower()
            if lower.endswith(".png") or lower.endswith(".jpg") or lower.endswith(".jpeg"):
                image_paths.append(os.path.join(root, f))
    if not image_paths:
        return []
    random.shuffle(image_paths)
    return image_paths[:n]


def _load_image_bytes(path: str) -> bytes:
    with open(path, "rb") as f:
        return f.read()


def _attention_from_model(model: AttentionTumorCNN, image_bytes: bytes, image_size: int) -> tuple[Image.Image, np.ndarray]:
    tensor, image = preprocess_image(image_bytes, image_size=image_size)
    _, _, _, attn = predict_with_attention(model, tensor)
    return image, np.array(attn, dtype=np.float32)


def create_attention_comparison_figure(
    baseline_ckpt: str,
    full_ckpt: str,
    val_dir: str,
    image_size: int,
    examples: int,
    output_dir: str,
) -> list[str]:
    baseline_model = load_model(baseline_ckpt)
    full_model = load_model(full_ckpt)
    sample_paths = _collect_sample_images(val_dir, examples)
    os.makedirs(output_dir, exist_ok=True)
    figure_paths: list[str] = []

    for idx, path in enumerate(sample_paths):
        image_bytes = _load_image_bytes(path)
        input_img, baseline_attn = _attention_from_model(baseline_model, image_bytes, image_size)
        _, full_attn = _attention_from_model(full_model, image_bytes, image_size)

        fig, axes = plt.subplots(1, 3, figsize=(10, 3.5))
        axes[0].imshow(input_img)
        axes[0].set_title("Input")
        axes[1].imshow(baseline_attn, cmap="jet")
        axes[1].set_title("Baseline Heatmap")
        axes[2].imshow(full_attn, cmap="jet")
        axes[2].set_title("Full Model Heatmap")
        for ax in axes:
            ax.axis("off")
        fig.tight_layout()
        out = os.path.join(output_dir, f"attention_compare_{idx + 1}.png")
        fig.savefig(out, dpi=220)
        plt.close(fig)
        figure_paths.append(out)

    return figure_paths


def _attention_for_tensor(model: AttentionTumorCNN, tensor: torch.Tensor) -> np.ndarray:
    with torch.no_grad():
        logits, fmap = model(tensor)
        pred = torch.argmax(logits, dim=1)
        attn = model.attention_map(fmap, logits, pred)
    return attn.squeeze().cpu().numpy().astype(np.float32)


def create_consistency_proof_figure(
    baseline_ckpt: str,
    full_ckpt: str,
    val_dir: str,
    image_size: int,
    examples: int,
    output_dir: str,
) -> tuple[list[str], dict]:
    baseline_model = load_model(baseline_ckpt)
    full_model = load_model(full_ckpt)
    sample_paths = _collect_sample_images(val_dir, examples)
    os.makedirs(output_dir, exist_ok=True)
    figure_paths: list[str] = []
    baseline_diffs: list[float] = []
    full_diffs: list[float] = []

    normalize = transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    tfm = transforms.Compose([transforms.Resize((image_size, image_size)), transforms.ToTensor(), normalize])

    for idx, path in enumerate(sample_paths):
        image = Image.open(path).convert("RGB")
        tensor = tfm(image).unsqueeze(0)
        aug_tensor = TF.hflip(tensor)

        base_attn_org = _attention_for_tensor(baseline_model, tensor)
        base_attn_aug = _attention_for_tensor(baseline_model, aug_tensor)
        base_attn_aug_aligned = np.fliplr(base_attn_aug)
        base_diff = np.abs(base_attn_org - base_attn_aug_aligned)

        full_attn_org = _attention_for_tensor(full_model, tensor)
        full_attn_aug = _attention_for_tensor(full_model, aug_tensor)
        full_attn_aug_aligned = np.fliplr(full_attn_aug)
        full_diff = np.abs(full_attn_org - full_attn_aug_aligned)

        baseline_diffs.append(float(base_diff.mean()))
        full_diffs.append(float(full_diff.mean()))

        fig, axes = plt.subplots(2, 3, figsize=(10, 6))
        axes[0, 0].imshow(image)
        axes[0, 0].set_title("Original")
        axes[0, 1].imshow(base_attn_org, cmap="jet")
        axes[0, 1].set_title("Baseline Attention")
        axes[0, 2].imshow(base_diff, cmap="hot")
        axes[0, 2].set_title("Baseline Difference")
        axes[1, 0].imshow(TF.hflip(image))
        axes[1, 0].set_title("Augmented")
        axes[1, 1].imshow(full_attn_org, cmap="jet")
        axes[1, 1].set_title("Full Attention")
        axes[1, 2].imshow(full_diff, cmap="hot")
        axes[1, 2].set_title("Full Difference")
        for ax in axes.flatten():
            ax.axis("off")
        fig.tight_layout()
        out = os.path.join(output_dir, f"consistency_compare_{idx + 1}.png")
        fig.savefig(out, dpi=220)
        plt.close(fig)
        figure_paths.append(out)

    base_m, base_s = _mean_std(baseline_diffs)
    full_m, full_s = _mean_std(full_diffs)
    return figure_paths, {
        "baseline_difference_mean": base_m,
        "baseline_difference_std": base_s,
        "full_difference_mean": full_m,
        "full_difference_std": full_s,
    }
