from datetime import datetime, timezone
from typing import Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field


class ClassProbability(BaseModel):
    category: str
    confidence: float


class PredictionOut(BaseModel):
    """API representation of a prediction record (never exposes OS filesystem paths)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    image_url: str
    predicted_category: str
    confidence: float = Field(..., ge=0.0, le=100.0)
    recycling_status: str
    disposal_guidance: str
    explanation: str
    local_variability_note: str
    created_at: datetime
    top_probabilities: Optional[List[ClassProbability]] = None


def ensure_utc_iso(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


class HistoryListResponse(BaseModel):
    items: List[PredictionOut]
    total: int
    page: int
    page_size: int
    total_pages: int
    has_more: bool


class DeleteResponse(BaseModel):
    deleted: bool
    id: int
    message: str


class CategoryCount(BaseModel):
    category: str
    count: int


class StatusCount(BaseModel):
    status: str
    count: int


class DailyActivity(BaseModel):
    date: str
    count: int


class StatsResponse(BaseModel):
    total_predictions: int
    recyclable_count: int
    conditionally_recyclable_count: int
    not_recyclable_count: int
    most_frequent_category: Optional[str] = None
    most_frequent_count: int = 0
    category_distribution: List[CategoryCount]
    status_distribution: List[StatusCount]
    recent_activity: List[DailyActivity]
    average_confidence: float = 0.0


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    model_architecture: Optional[str] = None
    num_classes: int = 0
    classes: List[str] = []
    model_accuracy_note: str
    error: Optional[str] = None
    preprocessing: Dict[str, object] = {}


class ErrorResponse(BaseModel):
    detail: str
    code: str
