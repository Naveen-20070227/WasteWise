from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, Float, Integer, String, Text

from app.database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class PredictionHistory(Base):
    """Persistent prediction record stored in SQLite."""

    __tablename__ = "prediction_history"

    id = Column(Integer, primary_key=True, index=True)
    image_path = Column(String(255), nullable=False)
    predicted_category = Column(String(100), nullable=False, index=True)
    confidence = Column(Float, nullable=False)
    recycling_status = Column(String(64), nullable=False, index=True)
    disposal_guidance = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now, index=True)
