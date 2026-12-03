from dataclasses import dataclass
import json
import logging
from pathlib import Path
from typing import List, Optional, Tuple

from PIL import Image
import torch
import torch.nn as nn
from torchvision import models

from app.services.image_preprocessing import build_eval_transform, preprocess_image

logger = logging.getLogger(__name__)


class ModelNotReadyError(RuntimeError):
    """Raised when inference is requested while the trained model is unavailable."""


@dataclass
class InferencePrediction:
    predicted_category: str
    confidence: float
    top_probabilities: List[Tuple[str, float]]


class WasteModelService:
    """Loads the trained MobileNetV3-Large checkpoint once and serves thread-safe inference."""

    def __init__(
        self,
        model_path: Path,
        classes_path: Path,
        image_size: int = 224,
        mean: Tuple[float, float, float] = (0.485, 0.456, 0.406),
        std: Tuple[float, float, float] = (0.229, 0.224, 0.225),
        resize_mode: str = "resize",
    ) -> None:
        self.model_path = model_path
        self.classes_path = classes_path
        self.image_size = image_size
        self.mean = mean
        self.std = std
        self.resize_mode = resize_mode

        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model: Optional[nn.Module] = None
        self.classes: List[str] = []
        self.load_error: Optional[str] = None
        self.architecture_name = "MobileNetV3-Large"
        self.checkpoint_metadata: dict = {}
        self.transform = build_eval_transform(
            image_size=self.image_size,
            mean=self.mean,
            std=self.std,
            resize_mode=self.resize_mode,
        )

    @property
    def is_loaded(self) -> bool:
        return self.model is not None and len(self.classes) > 0 and self.load_error is None

    def load(self) -> None:
        """Load class names and trained MobileNetV3-Large weights into eval mode."""
        self.model = None
        self.classes = []
        self.load_error = None

        if not self.classes_path.exists():
            self.load_error = (
                "Class labels file 'waste_classes.json' is missing. "
                "Place it in the configured model directory and restart the backend."
            )
            logger.error("Missing classes file at %s", self.classes_path)
            return

        if not self.model_path.exists():
            self.load_error = (
                "Trained model file 'best_mobilenetv3_waste.pth' is missing. "
                "Copy your trained weights from Colab into the model directory and restart the backend."
            )
            logger.error("Missing model file at %s", self.model_path)
            return

        try:
            raw_classes = json.loads(self.classes_path.read_text(encoding="utf-8"))
            if not isinstance(raw_classes, list) or not all(isinstance(c, str) for c in raw_classes):
                raise ValueError("waste_classes.json must contain a JSON array of class names.")
            if len(raw_classes) == 0:
                raise ValueError("waste_classes.json cannot be empty.")

            checkpoint = torch.load(self.model_path, map_location=self.device, weights_only=False)

            if isinstance(checkpoint, dict) and "model_state_dict" in checkpoint:
                state_dict = checkpoint["model_state_dict"]
                ckpt_classes = checkpoint.get("class_names")
                if isinstance(ckpt_classes, list) and len(ckpt_classes) == len(raw_classes):
                    if ckpt_classes != raw_classes:
                        logger.warning(
                            "Class ordering mismatch between checkpoint and waste_classes.json; "
                            "using checkpoint class_names ordering."
                        )
                        raw_classes = ckpt_classes
                if isinstance(checkpoint.get("image_size"), int):
                    self.image_size = int(checkpoint["image_size"])
                    self.transform = build_eval_transform(
                        image_size=self.image_size,
                        mean=self.mean,
                        std=self.std,
                        resize_mode=self.resize_mode,
                    )
                self.checkpoint_metadata = {
                    "best_epoch": checkpoint.get("best_epoch"),
                    "val_accuracy": checkpoint.get("val_accuracy"),
                }
            elif isinstance(checkpoint, dict) and "state_dict" in checkpoint:
                state_dict = checkpoint["state_dict"]
            elif isinstance(checkpoint, dict):
                state_dict = checkpoint
            else:
                raise ValueError("Unsupported checkpoint format in best_mobilenetv3_waste.pth.")

            # Build MobileNetV3-Large matching the trained classifier head
            model = models.mobilenet_v3_large(weights=None)
            in_features = model.classifier[3].in_features
            model.classifier[3] = nn.Linear(in_features, len(raw_classes))

            model.load_state_dict(state_dict, strict=True)
            model.to(self.device)
            model.eval()

            self.classes = raw_classes
            self.model = model
            logger.info(
                "Loaded %s with %d classes on device %s (image_size=%d).",
                self.architecture_name,
                len(self.classes),
                self.device,
                self.image_size,
            )
        except Exception as exc:
            self.model = None
            self.classes = []
            self.load_error = f"Failed to initialize MobileNetV3-Large model: {exc}"
            logger.exception("Model initialization failed")

    def predict(self, image: Image.Image) -> InferencePrediction:
        """Run deterministic PyTorch inference and return class probabilities."""
        if not self.is_loaded or self.model is None:
            raise ModelNotReadyError(
                self.load_error or "Model is not loaded on the backend."
            )

        input_tensor = preprocess_image(image, self.transform).to(self.device)

        with torch.inference_mode():
            logits = self.model(input_tensor)
            probabilities = torch.softmax(logits, dim=1).squeeze(0)

        probs_list = probabilities.detach().cpu().tolist()
        ranked = sorted(
            zip(self.classes, probs_list),
            key=lambda pair: pair[1],
            reverse=True,
        )

        best_category, best_prob = ranked[0]
        top_probs = [(cat, round(prob * 100.0, 2)) for cat, prob in ranked[:3]]

        return InferencePrediction(
            predicted_category=best_category,
            confidence=round(best_prob * 100.0, 2),
            top_probabilities=top_probs,
        )
