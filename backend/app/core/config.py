from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[2]
PROJECT_ROOT = BACKEND_DIR.parent


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env."""

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "WasteWise API"
    ENVIRONMENT: str = "development"
    DATABASE_URL: str = f"sqlite:///{(BACKEND_DIR / 'wastewise.db').as_posix()}"
    MODEL_PATH: str = str(PROJECT_ROOT / "model" / "best_mobilenetv3_waste.pth")
    CLASSES_PATH: str = str(PROJECT_ROOT / "model" / "waste_classes.json")
    RECYCLING_RULES_PATH: str = ""
    UPLOAD_DIR: str = str(BACKEND_DIR / "uploads")
    MAX_UPLOAD_SIZE_BYTES: int = 10 * 1024 * 1024  # 10 MB
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    IMAGE_SIZE: int = 224
    PREPROCESS_RESIZE_MODE: str = "resize"
    IMAGENET_MEAN: str = "0.485,0.456,0.406"
    IMAGENET_STD: str = "0.229,0.224,0.225"
    MODEL_ACCURACY_NOTE: str = "~89.13%"

    @field_validator("MAX_UPLOAD_SIZE_BYTES")
    @classmethod
    def validate_max_upload_size(cls, v: int) -> int:
        if v <= 0:
            raise ValueError("MAX_UPLOAD_SIZE_BYTES must be positive.")
        return v

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def mean_tuple(self) -> tuple[float, float, float]:
        parts = [float(x.strip()) for x in self.IMAGENET_MEAN.split(",")]
        if len(parts) != 3:
            raise ValueError("IMAGENET_MEAN must contain 3 comma-separated floats.")
        return (parts[0], parts[1], parts[2])

    @property
    def std_tuple(self) -> tuple[float, float, float]:
        parts = [float(x.strip()) for x in self.IMAGENET_STD.split(",")]
        if len(parts) != 3:
            raise ValueError("IMAGENET_STD must contain 3 comma-separated floats.")
        return (parts[0], parts[1], parts[2])

    def resolve_path(self, raw_path: str) -> Path:
        path = Path(raw_path)
        if not path.is_absolute():
            return (BACKEND_DIR / path).resolve()
        return path.resolve()

    @property
    def resolved_model_path(self) -> Path:
        return self.resolve_path(self.MODEL_PATH)

    @property
    def resolved_classes_path(self) -> Path:
        return self.resolve_path(self.CLASSES_PATH)

    @property
    def resolved_upload_dir(self) -> Path:
        return self.resolve_path(self.UPLOAD_DIR)


@lru_cache
def get_settings() -> Settings:
    return Settings()
