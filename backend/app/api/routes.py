from datetime import datetime, timezone
import logging
import math
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.database import get_db
from app.models.prediction import PredictionHistory
from app.schemas.prediction import (
    CategoryCount,
    ClassProbability,
    DailyActivity,
    DeleteResponse,
    HealthResponse,
    HistoryListResponse,
    PredictionOut,
    StatsResponse,
    StatusCount,
    ensure_utc_iso,
)
from app.services.image_preprocessing import (
    ImageValidationError,
    save_uploaded_image,
    validate_and_load_image,
)
from app.services.model_service import ModelNotReadyError, WasteModelService
from app.services.recycling_rules import (
    STATUS_CONDITIONALLY_RECYCLABLE,
    STATUS_NOT_RECYCLABLE,
    STATUS_RECYCLABLE,
    RecyclingRulesEngine,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["wastewise"])


def _to_public_image_url(stored_image_path: str) -> str:
    """Convert stored relative path (e.g. 'uploads/abc.jpg' or 'abc.jpg') to safe URL path."""
    filename = Path(stored_image_path).name
    return f"/uploads/{filename}"


def _serialize_record(
    record: PredictionHistory,
    rules_engine: RecyclingRulesEngine,
    top_probabilities: Optional[list[ClassProbability]] = None,
) -> PredictionOut:
    rule = rules_engine.get_rule(record.predicted_category)
    return PredictionOut(
        id=record.id,
        image_url=_to_public_image_url(record.image_path),
        predicted_category=record.predicted_category,
        confidence=round(float(record.confidence), 2),
        recycling_status=record.recycling_status,
        disposal_guidance=record.disposal_guidance,
        explanation=rule.explanation,
        local_variability_note=rule.local_variability_note,
        created_at=ensure_utc_iso(record.created_at),
        top_probabilities=top_probabilities,
    )


def _get_model_service(request: Request) -> WasteModelService:
    return request.app.state.model_service


def _get_rules_engine(request: Request) -> RecyclingRulesEngine:
    return request.app.state.rules_engine


@router.get("/health", response_model=HealthResponse)
def health_check(
    request: Request,
    settings: Settings = Depends(get_settings),
) -> HealthResponse:
    model_service = _get_model_service(request)
    is_ready = model_service.is_loaded
    return HealthResponse(
        status="ok" if is_ready else "degraded",
        model_loaded=is_ready,
        model_architecture=model_service.architecture_name if is_ready else None,
        num_classes=len(model_service.classes),
        classes=model_service.classes,
        model_accuracy_note=settings.MODEL_ACCURACY_NOTE,
        error=model_service.load_error,
        preprocessing={
            "image_size": model_service.image_size,
            "mean": list(model_service.mean),
            "std": list(model_service.std),
            "resize_mode": model_service.resize_mode,
        },
    )


@router.post(
    "/predict",
    response_model=PredictionOut,
    status_code=status.HTTP_201_CREATED,
)
async def predict_waste(
    request: Request,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> PredictionOut:
    model_service = _get_model_service(request)
    rules_engine = _get_rules_engine(request)

    if not model_service.is_loaded:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=model_service.load_error or "AI model is not loaded on the server.",
        )

    raw_bytes = await file.read()

    try:
        pil_image, extension = validate_and_load_image(
            raw_bytes=raw_bytes,
            max_size_bytes=settings.MAX_UPLOAD_SIZE_BYTES,
        )
    except ImageValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    try:
        inference = model_service.predict(pil_image)
    except ModelNotReadyError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        logger.exception("Model inference failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Model inference failed unexpectedly.",
        ) from exc

    rule = rules_engine.get_rule(inference.predicted_category)

    upload_dir = settings.resolved_upload_dir
    safe_filename = save_uploaded_image(raw_bytes, extension, upload_dir)
    relative_db_path = f"uploads/{safe_filename}"

    record = PredictionHistory(
        image_path=relative_db_path,
        predicted_category=inference.predicted_category,
        confidence=inference.confidence,
        recycling_status=rule.recycling_status,
        disposal_guidance=rule.disposal_guidance,
        created_at=datetime.now(timezone.utc),
    )

    try:
        db.add(record)
        db.commit()
        db.refresh(record)
    except Exception as exc:
        db.rollback()
        # Clean up orphaned file if DB persistence fails
        orphan_file = (upload_dir / safe_filename).resolve()
        if orphan_file.is_relative_to(upload_dir.resolve()) and orphan_file.exists():
            orphan_file.unlink(missing_ok=True)
        logger.exception("Failed to save prediction history record")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save prediction result to the database.",
        ) from exc

    top_probs = [
        ClassProbability(category=cat, confidence=conf)
        for cat, conf in inference.top_probabilities
    ]
    return _serialize_record(record, rules_engine, top_probabilities=top_probs)


@router.get("/history", response_model=HistoryListResponse)
def list_history(
    request: Request,
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=50),
    search: Optional[str] = Query(None, max_length=100),
    recycling_status: Optional[str] = Query(None, max_length=64),
    sort: str = Query("newest", pattern="^(newest|oldest)$"),
    db: Session = Depends(get_db),
) -> HistoryListResponse:
    rules_engine = _get_rules_engine(request)
    query = db.query(PredictionHistory)

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(PredictionHistory.predicted_category.ilike(term))

    if recycling_status and recycling_status.strip():
        query = query.filter(PredictionHistory.recycling_status == recycling_status.strip())

    total = query.count()

    if sort == "oldest":
        query = query.order_by(PredictionHistory.created_at.asc(), PredictionHistory.id.asc())
    else:
        query = query.order_by(PredictionHistory.created_at.desc(), PredictionHistory.id.desc())

    offset = (page - 1) * page_size
    rows = query.offset(offset).limit(page_size).all()

    total_pages = math.ceil(total / page_size) if total > 0 else 1
    has_more = page * page_size < total

    return HistoryListResponse(
        items=[_serialize_record(row, rules_engine) for row in rows],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        has_more=has_more,
    )


@router.get("/history/{prediction_id}", response_model=PredictionOut)
def get_history_item(
    prediction_id: int,
    request: Request,
    db: Session = Depends(get_db),
) -> PredictionOut:
    rules_engine = _get_rules_engine(request)
    record = (
        db.query(PredictionHistory)
        .filter(PredictionHistory.id == prediction_id)
        .first()
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Prediction record {prediction_id} was not found.",
        )
    return _serialize_record(record, rules_engine)


@router.delete("/history/{prediction_id}", response_model=DeleteResponse)
def delete_history_item(
    prediction_id: int,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> DeleteResponse:
    record = (
        db.query(PredictionHistory)
        .filter(PredictionHistory.id == prediction_id)
        .first()
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Prediction record {prediction_id} was not found.",
        )

    filename = Path(record.image_path).name
    upload_dir = settings.resolved_upload_dir.resolve()
    target_file = (upload_dir / filename).resolve()

    db.delete(record)
    db.commit()

    # Delete image only if no other DB row references it and it resolves safely inside UPLOAD_DIR
    if filename:
        remaining_refs = (
            db.query(PredictionHistory)
            .filter(PredictionHistory.image_path.endswith(filename))
            .count()
        )
        if (
            remaining_refs == 0
            and target_file.is_relative_to(upload_dir)
            and target_file.is_file()
        ):
            try:
                target_file.unlink(missing_ok=True)
            except OSError as exc:
                logger.warning("Could not delete image file %s: %s", filename, exc)

    return DeleteResponse(
        deleted=True,
        id=prediction_id,
        message=f"Prediction {prediction_id} deleted successfully.",
    )


@router.get("/stats", response_model=StatsResponse)
def get_stats(db: Session = Depends(get_db)) -> StatsResponse:
    total = db.query(func.count(PredictionHistory.id)).scalar() or 0
    if total == 0:
        return StatsResponse(
            total_predictions=0,
            recyclable_count=0,
            conditionally_recyclable_count=0,
            not_recyclable_count=0,
            most_frequent_category=None,
            most_frequent_count=0,
            category_distribution=[],
            status_distribution=[],
            recent_activity=[],
            average_confidence=0.0,
        )

    avg_conf = db.query(func.avg(PredictionHistory.confidence)).scalar() or 0.0

    category_rows = (
        db.query(
            PredictionHistory.predicted_category,
            func.count(PredictionHistory.id).label("cnt"),
        )
        .group_by(PredictionHistory.predicted_category)
        .order_by(func.count(PredictionHistory.id).desc())
        .all()
    )

    category_distribution = [
        CategoryCount(category=cat, count=cnt) for cat, cnt in category_rows
    ]
    most_frequent_category = category_rows[0][0] if category_rows else None
    most_frequent_count = int(category_rows[0][1]) if category_rows else 0

    status_rows = (
        db.query(
            PredictionHistory.recycling_status,
            func.count(PredictionHistory.id).label("cnt"),
        )
        .group_by(PredictionHistory.recycling_status)
        .all()
    )
    status_map = {s: int(cnt) for s, cnt in status_rows}

    ordered_statuses = [
        STATUS_RECYCLABLE,
        STATUS_CONDITIONALLY_RECYCLABLE,
        STATUS_NOT_RECYCLABLE,
    ]
    status_distribution = [
        StatusCount(status=s, count=status_map.get(s, 0))
        for s in ordered_statuses
        if status_map.get(s, 0) > 0
    ]

    # Compute daily activity from stored UTC timestamps
    records = db.query(PredictionHistory.created_at).order_by(PredictionHistory.created_at.asc()).all()
    daily_counts: dict[str, int] = {}
    for (created_at,) in records:
        dt = ensure_utc_iso(created_at)
        day_key = dt.strftime("%Y-%m-%d")
        daily_counts[day_key] = daily_counts.get(day_key, 0) + 1

    recent_activity = [
        DailyActivity(date=day, count=count)
        for day, count in sorted(daily_counts.items())[-14:]
    ]

    return StatsResponse(
        total_predictions=int(total),
        recyclable_count=status_map.get(STATUS_RECYCLABLE, 0),
        conditionally_recyclable_count=status_map.get(STATUS_CONDITIONALLY_RECYCLABLE, 0),
        not_recyclable_count=status_map.get(STATUS_NOT_RECYCLABLE, 0),
        most_frequent_category=most_frequent_category,
        most_frequent_count=most_frequent_count,
        category_distribution=category_distribution,
        status_distribution=status_distribution,
        recent_activity=recent_activity,
        average_confidence=round(float(avg_conf), 2),
    )
