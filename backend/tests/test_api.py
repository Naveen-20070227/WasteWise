from io import BytesIO
from pathlib import Path
import sys

from fastapi.testclient import TestClient
from PIL import Image
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.core.config import Settings, get_settings  # noqa: E402
from app.database import Base, get_db  # noqa: E402
from app.main import create_app  # noqa: E402
from app.services.model_service import ModelNotReadyError, WasteModelService  # noqa: E402


def make_test_image_bytes(fmt: str = "PNG", color=(34, 139, 34)) -> bytes:
    img = Image.new("RGB", (256, 256), color=color)
    buf = BytesIO()
    img.save(buf, format=fmt)
    return buf.getvalue()


@pytest.fixture()
def test_client(tmp_path: Path):
    db_file = tmp_path / "test_wastewise.db"
    upload_dir = tmp_path / "uploads"
    upload_dir.mkdir(parents=True, exist_ok=True)

    test_settings = Settings(
        DATABASE_URL=f"sqlite:///{db_file.as_posix()}",
        UPLOAD_DIR=str(upload_dir),
    )

    engine = create_engine(
        test_settings.DATABASE_URL,
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    app = create_app()

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_settings] = lambda: test_settings

    with TestClient(app) as client:
        yield client, upload_dir

    app.dependency_overrides.clear()
    engine.dispose()


def test_health_loads_real_mobilenetv3_model(test_client):
    client, _ = test_client
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["model_loaded"] is True
    assert data["model_architecture"] == "MobileNetV3-Large"
    assert data["num_classes"] == 9
    assert data["classes"] == [
        "Cardboard",
        "Food Organics",
        "Glass",
        "Metal",
        "Miscellaneous Trash",
        "Paper",
        "Plastic",
        "Textile Trash",
        "Vegetation",
    ]


def test_predict_history_stats_and_delete_workflow(test_client):
    client, upload_dir = test_client

    # Empty stats initially
    stats_empty = client.get("/api/stats")
    assert stats_empty.status_code == 200
    assert stats_empty.json()["total_predictions"] == 0

    # Predict PNG image
    png_bytes = make_test_image_bytes("PNG", color=(40, 120, 60))
    res = client.post(
        "/api/predict",
        files={"file": ("leaf_sample.png", png_bytes, "image/png")},
    )
    assert res.status_code == 201
    pred = res.json()

    assert pred["predicted_category"] in {
        "Cardboard",
        "Food Organics",
        "Glass",
        "Metal",
        "Miscellaneous Trash",
        "Paper",
        "Plastic",
        "Textile Trash",
        "Vegetation",
    }
    assert 0.0 <= pred["confidence"] <= 100.0
    assert pred["recycling_status"] in {
        "Recyclable",
        "Conditionally Recyclable",
        "Generally Not Recyclable",
    }
    assert pred["image_url"].startswith("/uploads/")
    assert "\\" not in pred["image_url"]
    assert ":" not in pred["image_url"]
    assert len(list(upload_dir.glob("*.png"))) == 1

    pred_id = pred["id"]

    # Retrieve single item
    detail = client.get(f"/api/history/{pred_id}")
    assert detail.status_code == 200
    assert detail.json()["id"] == pred_id
    assert detail.json()["predicted_category"] == pred["predicted_category"]

    # Predict second image (WEBP)
    webp_bytes = make_test_image_bytes("WEBP", color=(200, 180, 140))
    res2 = client.post(
        "/api/predict",
        files={"file": ("box_sample.webp", webp_bytes, "image/webp")},
    )
    assert res2.status_code == 201
    pred2 = res2.json()

    # History list & search filter
    history_res = client.get("/api/history?page=1&page_size=10&sort=newest")
    assert history_res.status_code == 200
    history_data = history_res.json()
    assert history_data["total"] == 2
    assert history_data["items"][0]["id"] == pred2["id"]

    filtered = client.get(
        f"/api/history?search={pred['predicted_category']}&recycling_status={pred['recycling_status']}"
    )
    assert filtered.status_code == 200
    assert filtered.json()["total"] >= 1

    # Stats computed from DB
    stats_res = client.get("/api/stats")
    assert stats_res.status_code == 200
    stats_data = stats_res.json()
    assert stats_data["total_predictions"] == 2
    assert stats_data["most_frequent_category"] is not None

    # Delete first record and verify file cleanup
    del_res = client.delete(f"/api/history/{pred_id}")
    assert del_res.status_code == 200
    assert del_res.json()["deleted"] is True
    assert len(list(upload_dir.glob("*.png"))) == 0

    missing_res = client.get(f"/api/history/{pred_id}")
    assert missing_res.status_code == 404


def test_predict_rejects_disguised_non_image_and_oversized_upload(test_client):
    client, _ = test_client

    # Fake .jpg containing plain text
    bad_res = client.post(
        "/api/predict",
        files={"file": ("fake.jpg", b"this is not an image", "image/jpeg")},
    )
    assert bad_res.status_code == 400

    # Oversized > 10 MB
    oversized = b"\x00" * (10 * 1024 * 1024 + 10)
    big_res = client.post(
        "/api/predict",
        files={"file": ("huge.png", oversized, "image/png")},
    )
    assert big_res.status_code == 400


def test_missing_model_fails_explicitly_without_fake_predictions(tmp_path: Path):
    service = WasteModelService(
        model_path=tmp_path / "does_not_exist.pth",
        classes_path=tmp_path / "missing_classes.json",
    )
    service.load()
    assert service.is_loaded is False
    assert service.load_error is not None

    img = Image.new("RGB", (224, 224))
    with pytest.raises(ModelNotReadyError):
        service.predict(img)
