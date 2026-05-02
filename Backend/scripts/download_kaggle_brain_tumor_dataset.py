from __future__ import annotations

import os
import shutil

import kagglehub


def _pick_source_root(download_path: str) -> str:
    candidates = [
        os.path.join(download_path, "Training"),
        os.path.join(download_path, "Testing"),
        os.path.join(download_path, "train"),
        os.path.join(download_path, "test"),
    ]
    if any(os.path.isdir(p) for p in candidates):
        return download_path
    for root, dirs, _ in os.walk(download_path):
        names = {d.lower() for d in dirs}
        if "training" in names and ("testing" in names or "test" in names):
            return root
    return download_path


def _copy_tree(src: str, dst: str) -> None:
    if not os.path.isdir(src):
        return
    os.makedirs(dst, exist_ok=True)
    for class_name in os.listdir(src):
        src_class = os.path.join(src, class_name)
        if os.path.isdir(src_class):
            shutil.copytree(src_class, os.path.join(dst, class_name), dirs_exist_ok=True)


def main() -> None:
    dataset = "masoudnickparvar/brain-tumor-mri-dataset"
    output_root = os.path.abspath("data/brain_tumor_mri")
    os.makedirs(output_root, exist_ok=True)

    download_path = kagglehub.dataset_download(dataset)
    source_root = _pick_source_root(download_path)

    train_src = os.path.join(source_root, "Training")
    val_src = os.path.join(source_root, "Testing")
    if not os.path.isdir(train_src):
        train_src = os.path.join(source_root, "train")
    if not os.path.isdir(val_src):
        val_src = os.path.join(source_root, "test")

    train_dst = os.path.join(output_root, "train")
    val_dst = os.path.join(output_root, "val")
    _copy_tree(train_src, train_dst)
    _copy_tree(val_src, val_dst)

    print("Dataset prepared.")
    print(f"Train dir: {train_dst}")
    print(f"Val dir: {val_dst}")


if __name__ == "__main__":
    main()
