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


class LocationDetails(BaseModel):
    laterality: str = Field(description="Left/Right hemisphere")
    depth: str | None = Field(default=None, description="Superficial/Deep")


class VisualizationData(BaseModel):
    confidence_distribution: dict = Field(description="Tumor vs Healthy confidence")
    class_probabilities: dict = Field(description="Probabilities for each class")
    attention_heatmap: list[list[float]] = Field(description="Attention map heatmap")


class Metrics(BaseModel):
    accuracy: float | None = None
    precision: float | None = None
    recall: float | None = None
    f1_score: float | None = None


class PredictResponse(BaseModel):
    # Core prediction
    predicted_index: int
    prediction: str = Field(description="Predicted class name")
    confidence: float
    probabilities: list[float]
    class_names: list[str] = Field(default=["Glioma", "Meningioma", "No Tumor", "Pituitary"])
    
    # Detailed analysis
    tumorType: str | None = Field(default=None, description="Type of tumor if detected")
    riskLevel: str = Field(default="Low", description="Risk level assessment")
    severity: str = Field(default="Minimal", description="Severity assessment")
    size: str = Field(default="N/A", description="Estimated tumor size")
    region: str = Field(default="N/A", description="Tumor region/location")
    locationDetails: LocationDetails = Field(default=LocationDetails(laterality="Central"))
    
    # Visual data
    attention_map: list[list[float]]
    saved_input_path: str | None = None
    saved_attention_path: str | None = None
    
    # Rich response data
    originalImageData: str | None = None
    heatmapImageData: str | None = None
    detailedReport: str | None = None
    visualizationData: VisualizationData | None = None
    metrics: Metrics | None = None
    model_name: str = Field(default="Attention-Guided Tumor CNN")
    
    # Metadata
    timestamp: str | None = None
    processing_time_ms: float | None = None
