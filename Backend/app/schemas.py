from pydantic import BaseModel, Field


class TrainRequest(BaseModel):
    train_dir: str = Field(..., description="Path to training image folder")
    val_dir: str = Field(..., description="Path to validation image folder")
    epochs: int = Field(default=20, ge=1, le=500)
    batch_size: int = Field(default=16, ge=1, le=256)
    learning_rate: float = Field(default=1e-3, gt=0)
    lambda_attention: float = Field(default=0.1, ge=0)
    lambda_consistency: float = Field(default=0.2, ge=0)
    image_size: int = Field(default=224, ge=64, le=1024)
    num_workers: int = Field(default=2, ge=0, le=32)
    checkpoint_path: str = Field(default="artifacts/model.pt")


class TrainResponse(BaseModel):
    message: str
    checkpoint_path: str
    history: dict


class RunExperimentsRequest(BaseModel):
    train_dir: str = Field(..., description="Path to training image folder")
    val_dir: str = Field(..., description="Path to validation image folder")
    epochs: int = Field(default=20, ge=1, le=500)
    batch_size: int = Field(default=16, ge=1, le=256)
    learning_rate: float = Field(default=1e-3, gt=0)
    image_size: int = Field(default=224, ge=64, le=1024)
    num_workers: int = Field(default=2, ge=0, le=32)
    output_dir: str = Field(default="artifacts/experiments")


class RepeatExperimentsRequest(BaseModel):
    train_dir: str = Field(..., description="Path to training image folder")
    val_dir: str = Field(..., description="Path to validation image folder")
    seeds: list[int] = Field(default=[42, 123, 999], min_length=3, max_length=10)
    epochs: int = Field(default=20, ge=1, le=500)
    batch_size: int = Field(default=16, ge=1, le=256)
    learning_rate: float = Field(default=1e-3, gt=0)
    image_size: int = Field(default=224, ge=64, le=1024)
    num_workers: int = Field(default=2, ge=0, le=32)
    lambda_attention: float = Field(default=0.1, ge=0)
    lambda_consistency: float = Field(default=0.2, ge=0)
    output_dir: str = Field(default="artifacts/repeat_experiments")
    visuals_dir: str = Field(default="artifacts/figures")
    examples_per_comparison: int = Field(default=6, ge=2, le=20)


class ExperimentResult(BaseModel):
    model: str
    checkpoint_path: str
    accuracy: float
    precision: float
    recall: float
    f1_score: float
    roc_auc: float


class RunExperimentsResponse(BaseModel):
    message: str
    output_dir: str
    results: list[ExperimentResult]
    markdown_table: str


class AggregateResult(BaseModel):
    model: str
    accuracy: str
    precision: str
    recall: str
    f1_score: str
    roc_auc: str


class RepeatExperimentsResponse(BaseModel):
    message: str
    output_dir: str
    per_run_csv_path: str
    aggregate_csv_path: str
    aggregate_markdown_table: str
    aggregate_results: list[AggregateResult]
    bar_chart_path: str
    attention_figure_paths: list[str]
    consistency_figure_paths: list[str]


class PredictResponse(BaseModel):
    predicted_index: int
    confidence: float
    probabilities: list[float]
    attention_map: list[list[float]]
    saved_input_path: str | None = None
    saved_attention_path: str | None = None
