from fastapi import APIRouter, HTTPException

from app.schemas import (
    AggregateResult,
    RepeatExperimentsRequest,
    RepeatExperimentsResponse,
    RunExperimentsRequest,
    RunExperimentsResponse,
    TrainRequest,
    TrainResponse,
)
from app.services.reporting import (
    create_attention_comparison_figure,
    create_consistency_proof_figure,
    plot_accuracy_f1_bar,
)
from app.services.training import TrainConfig, run_experiments, run_repeated_experiments, train_model


router = APIRouter(tags=["training"])


@router.post("/train", response_model=TrainResponse)
def train_endpoint(payload: TrainRequest) -> TrainResponse:
    try:
        config = TrainConfig(**payload.model_dump())
        history = train_model(config)
        return TrainResponse(
            message="Training completed successfully.",
            checkpoint_path=config.checkpoint_path,
            history=history,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/experiments/run", response_model=RunExperimentsResponse)
def run_experiments_endpoint(payload: RunExperimentsRequest) -> RunExperimentsResponse:
    try:
        config = TrainConfig(
            train_dir=payload.train_dir,
            val_dir=payload.val_dir,
            epochs=payload.epochs,
            batch_size=payload.batch_size,
            learning_rate=payload.learning_rate,
            lambda_attention=0.1,
            lambda_consistency=0.2,
            image_size=payload.image_size,
            num_workers=payload.num_workers,
            checkpoint_path="",
        )
        output = run_experiments(config, payload.output_dir)
        return RunExperimentsResponse(
            message="All experiments completed successfully.",
            output_dir=output["output_dir"],
            results=output["results"],
            markdown_table=output["markdown_table"],
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/experiments/repeat", response_model=RepeatExperimentsResponse)
def run_repeated_experiments_endpoint(payload: RepeatExperimentsRequest) -> RepeatExperimentsResponse:
    try:
        config = TrainConfig(
            train_dir=payload.train_dir,
            val_dir=payload.val_dir,
            epochs=payload.epochs,
            batch_size=payload.batch_size,
            learning_rate=payload.learning_rate,
            lambda_attention=payload.lambda_attention,
            lambda_consistency=payload.lambda_consistency,
            image_size=payload.image_size,
            num_workers=payload.num_workers,
            checkpoint_path="",
        )
        result = run_repeated_experiments(config, payload.seeds, payload.output_dir)
        bar_chart_path = plot_accuracy_f1_bar(
            aggregate_rows=result["aggregate_rows"],
            output_path=f"{payload.visuals_dir}/accuracy_f1_comparison.png",
        )

        first_seed = payload.seeds[0]
        baseline_ckpt = f"{payload.output_dir}/seed_{first_seed}/baseline.pt"
        full_ckpt = f"{payload.output_dir}/seed_{first_seed}/full.pt"
        attention_paths = create_attention_comparison_figure(
            baseline_ckpt=baseline_ckpt,
            full_ckpt=full_ckpt,
            val_dir=payload.val_dir,
            image_size=payload.image_size,
            examples=payload.examples_per_comparison,
            output_dir=f"{payload.visuals_dir}/attention_examples",
        )
        consistency_paths, _ = create_consistency_proof_figure(
            baseline_ckpt=baseline_ckpt,
            full_ckpt=full_ckpt,
            val_dir=payload.val_dir,
            image_size=payload.image_size,
            examples=payload.examples_per_comparison,
            output_dir=f"{payload.visuals_dir}/consistency_examples",
        )

        agg_out: list[AggregateResult] = []
        for row in result["aggregate_rows"]:
            agg_out.append(
                AggregateResult(
                    model=row["model"],
                    accuracy=f"{row['accuracy_mean']:.4f} ± {row['accuracy_std']:.4f}",
                    precision=f"{row['precision_mean']:.4f} ± {row['precision_std']:.4f}",
                    recall=f"{row['recall_mean']:.4f} ± {row['recall_std']:.4f}",
                    f1_score=f"{row['f1_mean']:.4f} ± {row['f1_std']:.4f}",
                    roc_auc=f"{row['roc_auc_mean']:.4f} ± {row['roc_auc_std']:.4f}",
                )
            )

        return RepeatExperimentsResponse(
            message="Repeated experiments and figures completed successfully.",
            output_dir=result["output_dir"],
            per_run_csv_path=result["per_run_csv_path"],
            aggregate_csv_path=result["aggregate_csv_path"],
            aggregate_markdown_table=result["aggregate_markdown_table"],
            aggregate_results=agg_out,
            bar_chart_path=bar_chart_path,
            attention_figure_paths=attention_paths,
            consistency_figure_paths=consistency_paths,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
