from __future__ import annotations

import csv
import os
import random
from dataclasses import dataclass

import numpy as np
import torch
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score, roc_auc_score
from torch.utils.data import DataLoader, Subset
from torchvision import datasets, transforms
from torchvision.transforms import functional as TF

from app.models.losses import attention_compactness_loss, classification_loss, consistency_loss
from app.models.network import AttentionTumorCNN


@dataclass
class TrainConfig:
    train_dir: str
    val_dir: str
    epochs: int
    batch_size: int
    learning_rate: float
    lambda_attention: float
    lambda_consistency: float
    image_size: int
    num_workers: int
    checkpoint_path: str
    max_train_images: int | None = None
    max_val_images: int | None = None
    verbose: bool = True


def set_seed(seed: int) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)
    torch.backends.cudnn.deterministic = True
    torch.backends.cudnn.benchmark = False


def _balanced_subset(dataset: datasets.ImageFolder, max_images: int) -> Subset:
    num_classes = len(dataset.classes)
    if max_images < num_classes:
        max_images = num_classes

    per_class = max_images // num_classes
    remainder = max_images % num_classes
    class_indices: dict[int, list[int]] = {i: [] for i in range(num_classes)}
    for idx, (_, label) in enumerate(dataset.samples):
        class_indices[label].append(idx)

    selected: list[int] = []
    for cls, indices in class_indices.items():
        random.shuffle(indices)
        take = min(per_class + (1 if cls < remainder else 0), len(indices))
        selected.extend(indices[:take])

    if len(selected) < max_images:
        remaining = [idx for cls, indices in class_indices.items() for idx in indices if idx not in selected]
        random.shuffle(remaining)
        selected.extend(remaining[: max_images - len(selected)])

    return Subset(dataset, selected[:max_images])


def _loaders(cfg: TrainConfig):
    normalize = transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    base = transforms.Compose(
        [
            transforms.Resize((cfg.image_size, cfg.image_size)),
            transforms.ToTensor(),
            normalize,
        ]
    )
    train_ds = datasets.ImageFolder(cfg.train_dir, transform=base)
    val_ds = datasets.ImageFolder(cfg.val_dir, transform=base)

    if cfg.max_train_images is not None and cfg.max_train_images < len(train_ds):
        train_ds = _balanced_subset(train_ds, cfg.max_train_images)
    if cfg.max_val_images is not None and cfg.max_val_images < len(val_ds):
        val_ds = _balanced_subset(val_ds, cfg.max_val_images)

    train_loader = DataLoader(
        train_ds,
        batch_size=cfg.batch_size,
        shuffle=True,
        num_workers=0,  # Changed to 0 for Windows compatibility
        pin_memory=False,  # Changed to False for Windows compatibility
    )
    val_loader = DataLoader(
        val_ds,
        batch_size=cfg.batch_size,
        shuffle=False,
        num_workers=0,  # Changed to 0 for Windows compatibility
        pin_memory=False,  # Changed to False for Windows compatibility
    )

    return train_loader, val_loader, len(train_ds.dataset.classes) if isinstance(train_ds, Subset) else len(train_ds.classes)


def _augment_batch(images: torch.Tensor) -> torch.Tensor:
    # Deterministic, invertible augmentation used for consistency signal.
    return TF.hflip(images)


def _evaluate_model(model: AttentionTumorCNN, val_loader: DataLoader, device: torch.device, num_classes: int) -> dict:
    model.eval()
    all_true: list[int] = []
    all_pred: list[int] = []
    all_probs: list[list[float]] = []
    with torch.no_grad():
        for images, labels in val_loader:
            images = images.to(device)
            labels = labels.to(device)
            logits, _ = model(images)
            probs = torch.softmax(logits, dim=1)
            preds = torch.argmax(probs, dim=1)
            all_true.extend(labels.cpu().numpy().tolist())
            all_pred.extend(preds.cpu().numpy().tolist())
            all_probs.extend(probs.cpu().numpy().tolist())

    y_true = np.array(all_true)
    y_pred = np.array(all_pred)
    y_prob = np.array(all_probs)
    y_true_one_hot = np.eye(num_classes)[y_true]
    try:
        roc_auc = roc_auc_score(y_true_one_hot, y_prob, multi_class="ovr", average="macro")
    except ValueError:
        roc_auc = 0.0

    return {
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "precision": float(precision_score(y_true, y_pred, average="macro", zero_division=0)),
        "recall": float(recall_score(y_true, y_pred, average="macro", zero_division=0)),
        "f1_score": float(f1_score(y_true, y_pred, average="macro", zero_division=0)),
        "roc_auc": float(roc_auc),
    }


def train_model(cfg: TrainConfig, seed: int | None = None, model_name: str = "Model") -> dict:
    if seed is not None:
        set_seed(seed)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    train_loader, val_loader, num_classes = _loaders(cfg)
    model = AttentionTumorCNN(num_classes=num_classes).to(device)
    optimizer = torch.optim.Adam(model.parameters(), lr=cfg.learning_rate)

    history = {"train_loss": [], "val_acc": []}
    best_val_acc = 0.0

    for epoch in range(cfg.epochs):
        model.train()
        running_loss = 0.0
        total = 0

        for images, labels in train_loader:
            images = images.to(device)
            labels = labels.to(device)
            aug_images = _augment_batch(images)

            logits, fmap = model(images)
            logits_aug, fmap_aug = model(aug_images)

            attn = model.attention_map(fmap, logits, labels)
            attn_aug = model.attention_map(fmap_aug, logits_aug, labels)
            attn_aug_aligned = TF.hflip(attn_aug)

            loss_cls = classification_loss(logits, labels)
            loss_attn = attention_compactness_loss(attn)
            loss_cons = consistency_loss(attn, attn_aug_aligned)

            loss = loss_cls + cfg.lambda_attention * loss_attn + cfg.lambda_consistency * loss_cons

            optimizer.zero_grad(set_to_none=True)
            loss.backward()
            optimizer.step()

            bsz = images.size(0)
            running_loss += loss.item() * bsz
            total += bsz

        epoch_train_loss = running_loss / max(total, 1)
        history["train_loss"].append(epoch_train_loss)

        model.eval()
        correct = 0
        val_total = 0
        with torch.no_grad():
            for images, labels in val_loader:
                images = images.to(device)
                labels = labels.to(device)
                logits, _ = model(images)
                preds = torch.argmax(logits, dim=1)
                correct += (preds == labels).sum().item()
                val_total += labels.size(0)

        val_acc = correct / max(val_total, 1)
        history["val_acc"].append(val_acc)

        if cfg.verbose:
            percent = int((epoch + 1) / cfg.epochs * 100)
            print(f"[{model_name}] Epoch {epoch + 1}/{cfg.epochs} ({percent}%) | train_loss={epoch_train_loss:.4f} | val_acc={val_acc:.4f}")

        if val_acc >= best_val_acc:
            best_val_acc = val_acc
            os.makedirs(os.path.dirname(cfg.checkpoint_path) or ".", exist_ok=True)
            torch.save({"state_dict": model.state_dict(), "num_classes": num_classes}, cfg.checkpoint_path)

    return history


def run_experiments(cfg: TrainConfig, output_dir: str) -> dict:
    os.makedirs(output_dir, exist_ok=True)
    base_variants = [
        ("Baseline", 0.0, 0.0, "baseline.pt"),
        ("+ Attention", cfg.lambda_attention, 0.0, "attention.pt"),
        ("+ Consistency", cfg.lambda_attention, cfg.lambda_consistency, "full.pt"),
    ]

    results: list[dict] = []
    metrics_csv_path = os.path.join(output_dir, "metrics.csv")
    table_path = os.path.join(output_dir, "metrics.md")

    for name, lambda_attn, lambda_cons, ckpt_name in base_variants:
        variant_cfg = TrainConfig(
            train_dir=cfg.train_dir,
            val_dir=cfg.val_dir,
            epochs=cfg.epochs,
            batch_size=cfg.batch_size,
            learning_rate=cfg.learning_rate,
            lambda_attention=lambda_attn,
            lambda_consistency=lambda_cons,
            image_size=cfg.image_size,
            num_workers=cfg.num_workers,
            checkpoint_path=os.path.join(output_dir, ckpt_name),
        )

        train_model(variant_cfg, model_name=name)
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        _, val_loader, num_classes = _loaders(variant_cfg)
        ckpt = torch.load(variant_cfg.checkpoint_path, map_location=device)
        model = AttentionTumorCNN(num_classes=ckpt["num_classes"]).to(device)
        model.load_state_dict(ckpt["state_dict"])

        metrics = _evaluate_model(model, val_loader, device, num_classes)
        results.append(
            {
                "model": name,
                "checkpoint_path": variant_cfg.checkpoint_path,
                **metrics,
            }
        )

    # Normalize paths for cross-platform compatibility
    for result in results:
        result["checkpoint_path"] = result["checkpoint_path"].replace("\\", "/")

    with open(metrics_csv_path, "w", newline="", encoding="utf-8") as csv_file:
        writer = csv.DictWriter(
            csv_file,
            fieldnames=["model", "checkpoint_path", "accuracy", "precision", "recall", "f1_score", "roc_auc"],
        )
        writer.writeheader()
        writer.writerows(results)

    table_lines = [
        "| Model | Accuracy | Precision | Recall | F1-score | ROC-AUC |",
        "|---|---:|---:|---:|---:|---:|",
    ]
    for row in results:
        table_lines.append(
            f"| {row['model']} | {row['accuracy']:.4f} | {row['precision']:.4f} | {row['recall']:.4f} | "
            f"{row['f1_score']:.4f} | {row['roc_auc']:.4f} |"
        )

    markdown_table = "\n".join(table_lines)
    with open(table_path, "w", encoding="utf-8") as md_file:
        md_file.write(markdown_table + "\n")

    return {
        "output_dir": output_dir,
        "metrics_csv_path": metrics_csv_path,
        "metrics_markdown_path": table_path,
        "results": results,
        "markdown_table": markdown_table,
    }


def run_repeated_experiments(
    cfg: TrainConfig,
    seeds: list[int],
    output_dir: str,
) -> dict:
    os.makedirs(output_dir, exist_ok=True)
    per_run_rows: list[dict] = []
    aggregate_rows: list[dict] = []
    variants = [
        ("Baseline", 0.0, 0.0, "baseline"),
        ("Attention", cfg.lambda_attention, 0.0, "attention"),
        ("Full", cfg.lambda_attention, cfg.lambda_consistency, "full"),
    ]

    for seed in seeds:
        seed_dir = os.path.join(output_dir, f"seed_{seed}")
        os.makedirs(seed_dir, exist_ok=True)
        for model_name, lambda_attn, lambda_cons, slug in variants:
            variant_cfg = TrainConfig(
                train_dir=cfg.train_dir,
                val_dir=cfg.val_dir,
                epochs=cfg.epochs,
                batch_size=cfg.batch_size,
                learning_rate=cfg.learning_rate,
                lambda_attention=lambda_attn,
                lambda_consistency=lambda_cons,
                image_size=cfg.image_size,
                num_workers=cfg.num_workers,
                checkpoint_path=os.path.join(seed_dir, f"{slug}.pt"),
                max_train_images=cfg.max_train_images,
                max_val_images=cfg.max_val_images,
                verbose=cfg.verbose,
            )
            train_model(variant_cfg, seed=seed, model_name=model_name)

            device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
            _, val_loader, num_classes = _loaders(variant_cfg)
            ckpt = torch.load(variant_cfg.checkpoint_path, map_location=device)
            model = AttentionTumorCNN(num_classes=ckpt["num_classes"]).to(device)
            model.load_state_dict(ckpt["state_dict"])
            metrics = _evaluate_model(model, val_loader, device, num_classes)

            per_run_rows.append(
                {
                    "seed": seed,
                    "model": model_name,
                    "checkpoint_path": variant_cfg.checkpoint_path,
                    **metrics,
                }
            )

    for model_name in ("Baseline", "Attention", "Full"):
        model_rows = [r for r in per_run_rows if r["model"] == model_name]
        aggregate_rows.append(
            {
                "model": model_name,
                "accuracy_mean": float(np.mean([r["accuracy"] for r in model_rows])),
                "accuracy_std": float(np.std([r["accuracy"] for r in model_rows], ddof=1)) if len(model_rows) > 1 else 0.0,
                "precision_mean": float(np.mean([r["precision"] for r in model_rows])),
                "precision_std": float(np.std([r["precision"] for r in model_rows], ddof=1)) if len(model_rows) > 1 else 0.0,
                "recall_mean": float(np.mean([r["recall"] for r in model_rows])),
                "recall_std": float(np.std([r["recall"] for r in model_rows], ddof=1)) if len(model_rows) > 1 else 0.0,
                "f1_mean": float(np.mean([r["f1_score"] for r in model_rows])),
                "f1_std": float(np.std([r["f1_score"] for r in model_rows], ddof=1)) if len(model_rows) > 1 else 0.0,
                "roc_auc_mean": float(np.mean([r["roc_auc"] for r in model_rows])),
                "roc_auc_std": float(np.std([r["roc_auc"] for r in model_rows], ddof=1)) if len(model_rows) > 1 else 0.0,
            }
        )

    per_run_csv = os.path.join(output_dir, "metrics_per_run.csv")
    aggregate_csv = os.path.join(output_dir, "metrics_aggregate.csv")
    aggregate_md = os.path.join(output_dir, "metrics_aggregate.md")

    with open(per_run_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=["seed", "model", "checkpoint_path", "accuracy", "precision", "recall", "f1_score", "roc_auc"],
        )
        writer.writeheader()
        writer.writerows(per_run_rows)

    with open(aggregate_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=[
                "model",
                "accuracy_mean",
                "accuracy_std",
                "precision_mean",
                "precision_std",
                "recall_mean",
                "recall_std",
                "f1_mean",
                "f1_std",
                "roc_auc_mean",
                "roc_auc_std",
            ],
        )
        writer.writeheader()
        writer.writerows(aggregate_rows)

    table_lines = [
        "| Model | Accuracy | Precision | Recall | F1 | ROC-AUC |",
        "|---|---:|---:|---:|---:|---:|",
    ]
    for row in aggregate_rows:
        table_lines.append(
            f"| {row['model']} | {row['accuracy_mean']:.4f} ± {row['accuracy_std']:.4f} | "
            f"{row['precision_mean']:.4f} ± {row['precision_std']:.4f} | "
            f"{row['recall_mean']:.4f} ± {row['recall_std']:.4f} | "
            f"{row['f1_mean']:.4f} ± {row['f1_std']:.4f} | "
            f"{row['roc_auc_mean']:.4f} ± {row['roc_auc_std']:.4f} |"
        )
    aggregate_table = "\n".join(table_lines)
    with open(aggregate_md, "w", encoding="utf-8") as f:
        f.write(aggregate_table + "\n")

    return {
        "output_dir": output_dir,
        "per_run_csv_path": per_run_csv,
        "aggregate_csv_path": aggregate_csv,
        "aggregate_markdown_path": aggregate_md,
        "aggregate_markdown_table": aggregate_table,
        "per_run_rows": per_run_rows,
        "aggregate_rows": aggregate_rows,
    }
