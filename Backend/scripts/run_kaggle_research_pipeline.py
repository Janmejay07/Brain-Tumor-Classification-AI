from __future__ import annotations

import argparse
import os
import sys

# Add Backend folder to path so imports work correctly
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app.services.reporting import (
    create_attention_comparison_figure,
    create_consistency_proof_figure,
    plot_accuracy_f1_bar,
)
from app.services.training import TrainConfig, run_repeated_experiments


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Run repeated experiments and generate research figures.")
    parser.add_argument("--train-dir", required=True)
    parser.add_argument("--val-dir", required=True)
    parser.add_argument("--output-dir", default="artifacts/repeat_experiments")
    parser.add_argument("--figures-dir", default="artifacts/figures")
    parser.add_argument("--seeds", nargs="+", type=int, default=[42, 123, 999, 2024, 7])
    parser.add_argument("--epochs", type=int, default=20)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--learning-rate", type=float, default=1e-3)
    parser.add_argument("--image-size", type=int, default=224)
    parser.add_argument("--num-workers", type=int, default=2)
    parser.add_argument("--lambda-attention", type=float, default=0.1)
    parser.add_argument("--lambda-consistency", type=float, default=0.2)
    parser.add_argument("--max-train-images", type=int, default=None)
    parser.add_argument("--max-val-images", type=int, default=None)
    parser.add_argument("--examples", type=int, default=6)
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    os.makedirs(args.output_dir, exist_ok=True)
    os.makedirs(args.figures_dir, exist_ok=True)

    cfg = TrainConfig(
        train_dir=args.train_dir,
        val_dir=args.val_dir,
        epochs=args.epochs,
        batch_size=args.batch_size,
        learning_rate=args.learning_rate,
        lambda_attention=args.lambda_attention,
        lambda_consistency=args.lambda_consistency,
        image_size=args.image_size,
        num_workers=args.num_workers,
        checkpoint_path="",
        max_train_images=args.max_train_images,
        max_val_images=args.max_val_images,
        verbose=True,
    )
    result = run_repeated_experiments(cfg=cfg, seeds=args.seeds, output_dir=args.output_dir)

    bar_chart = plot_accuracy_f1_bar(result["aggregate_rows"], f"{args.figures_dir}/accuracy_f1_comparison.png")
    first_seed = args.seeds[0]
    baseline_ckpt = f"{args.output_dir}/seed_{first_seed}/baseline.pt"
    full_ckpt = f"{args.output_dir}/seed_{first_seed}/full.pt"

    attention_paths = create_attention_comparison_figure(
        baseline_ckpt=baseline_ckpt,
        full_ckpt=full_ckpt,
        val_dir=args.val_dir,
        image_size=args.image_size,
        examples=args.examples,
        output_dir=f"{args.figures_dir}/attention_examples",
    )
    consistency_paths, consistency_stats = create_consistency_proof_figure(
        baseline_ckpt=baseline_ckpt,
        full_ckpt=full_ckpt,
        val_dir=args.val_dir,
        image_size=args.image_size,
        examples=args.examples,
        output_dir=f"{args.figures_dir}/consistency_examples",
    )

    print("Pipeline complete.")
    print(f"Per-run metrics: {result['per_run_csv_path']}")
    print(f"Aggregate metrics: {result['aggregate_csv_path']}")
    print(f"Aggregate table: {result['aggregate_markdown_path']}")
    print(f"Bar chart: {bar_chart}")
    print(f"Attention figures: {len(attention_paths)} files")
    print(f"Consistency figures: {len(consistency_paths)} files")
    print(f"Consistency stats: {consistency_stats}")


if __name__ == "__main__":
    main()
