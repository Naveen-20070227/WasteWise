from io import BytesIO
from pathlib import Path
from typing import Tuple
import uuid

from PIL import Image, ImageOps, UnidentifiedImageError
import torch
from torchvision import transforms

ALLOWED_PIL_FORMATS = {
    "JPEG": ".jpg",
    "PNG": ".png",
    "WEBP": ".webp",
}


class ImageValidationError(ValueError):
    """Raised when an uploaded file fails image content or size validation."""


def build_eval_transform(
    image_size: int = 224,
    mean: Tuple[float, float, float] = (0.485, 0.456, 0.406),
    std: Tuple[float, float, float] = (0.229, 0.224, 0.225),
    resize_mode: str = "resize",
) -> transforms.Compose:
    """
    Create the deterministic inference preprocessing pipeline matching MobileNetV3-Large training.
    """
    if resize_mode == "center_crop":
        resize_ops = [
            transforms.Resize(int(image_size * 256 / 224)),
            transforms.CenterCrop(image_size),
        ]
    else:
        resize_ops = [transforms.Resize((image_size, image_size))]

    return transforms.Compose(
        [
            *resize_ops,
            transforms.ToTensor(),
            transforms.Normalize(mean=mean, std=std),
        ]
    )


def validate_and_load_image(raw_bytes: bytes, max_size_bytes: int) -> Tuple[Image.Image, str]:
    """
    Validate raw upload bytes by inspecting actual image headers/pixels with Pillow.
    Never trusts the file extension or MIME header alone.
    """
    if not raw_bytes:
        raise ImageValidationError("Uploaded file is empty.")

    if len(raw_bytes) > max_size_bytes:
        max_mb = max_size_bytes / (1024 * 1024)
        raise ImageValidationError(
            f"Uploaded image exceeds the maximum allowed size of {max_mb:.1f} MB."
        )

    try:
        with Image.open(BytesIO(raw_bytes)) as probe:
            detected_format = (probe.format or "").upper()
            probe.verify()
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ImageValidationError("Uploaded file is not a valid or readable image.") from exc

    if detected_format not in ALLOWED_PIL_FORMATS:
        raise ImageValidationError(
            "Unsupported image format. Please upload a valid JPG, JPEG, PNG, or WEBP image."
        )

    try:
        with Image.open(BytesIO(raw_bytes)) as img:
            normalized = ImageOps.exif_transpose(img).convert("RGB")
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ImageValidationError("Failed to decode image pixel data.") from exc

    extension = ALLOWED_PIL_FORMATS[detected_format]
    return normalized, extension


def preprocess_image(image: Image.Image, transform: transforms.Compose) -> torch.Tensor:
    """Transform an RGB PIL image into a batched [1, C, H, W] float tensor."""
    tensor = transform(image)
    return tensor.unsqueeze(0)


def save_uploaded_image(image_bytes: bytes, extension: str, upload_dir: Path) -> str:
    """
    Persist uploaded image bytes under a safe UUID filename and return its relative filename.
    """
    upload_dir.mkdir(parents=True, exist_ok=True)
    safe_filename = f"{uuid.uuid4().hex}{extension}"
    destination = (upload_dir / safe_filename).resolve()

    if not destination.is_relative_to(upload_dir.resolve()):
        raise ImageValidationError("Invalid upload destination path.")

    destination.write_bytes(image_bytes)
    return safe_filename
