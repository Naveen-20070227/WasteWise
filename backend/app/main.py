from contextlib import asynccontextmanager
import logging
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.routes import router as api_router
from app.core.config import get_settings
from app.database import init_db
from app.services.model_service import WasteModelService
from app.services.recycling_rules import RecyclingRulesEngine

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("wastewise")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()

    # Ensure persistent database tables and upload directory exist
    init_db()
    upload_dir = settings.resolved_upload_dir
    upload_dir.mkdir(parents=True, exist_ok=True)

    # Load configurable recycling rules
    rules_path = (
        settings.resolve_path(settings.RECYCLING_RULES_PATH)
        if settings.RECYCLING_RULES_PATH
        else None
    )
    app.state.rules_engine = RecyclingRulesEngine(rules_override_path=rules_path)

    # Load trained MobileNetV3-Large model once on startup
    model_service = WasteModelService(
        model_path=settings.resolved_model_path,
        classes_path=settings.resolved_classes_path,
        image_size=settings.IMAGE_SIZE,
        mean=settings.mean_tuple,
        std=settings.std_tuple,
        resize_mode=settings.PREPROCESS_RESIZE_MODE,
    )
    model_service.load()
    app.state.model_service = model_service

    if model_service.is_loaded:
        logger.info("WasteWise backend ready with MobileNetV3-Large model.")
    else:
        logger.warning("WasteWise backend started in degraded mode: %s", model_service.load_error)

    yield


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title=settings.APP_NAME,
        version="1.0.0",
        description="AI-powered waste segregation API backed by MobileNetV3-Large and SQLite.",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    upload_dir: Path = settings.resolved_upload_dir
    upload_dir.mkdir(parents=True, exist_ok=True)
    app.mount("/uploads", StaticFiles(directory=str(upload_dir)), name="uploads")

    app.include_router(api_router)
    return app


app = create_app()
