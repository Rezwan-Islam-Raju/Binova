"""Image uploads: save, type & size validation, deleting old files.

The file type is detected from the first few bytes of the file (not from the name or Content-Type).
Saved files are served at `/uploads/...` URLs (StaticFiles in main.py).
"""

import uuid
from pathlib import Path

from fastapi import UploadFile

from app.core.config import settings
from app.core.errors import AppError

PUBLIC_PREFIX = "/uploads/"


def _detect_image_extension(head: bytes) -> str | None:
    if head.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if head.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return ".webp"
    return None


def _upload_root() -> Path:
    return Path(settings.UPLOAD_DIR).resolve()


def save_image(upload: UploadFile, folder: str) -> str:
    """Save an image and return its public URL, e.g. `/uploads/categories/12/ab12….png`."""
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    data = upload.file.read(max_bytes + 1)
    if not data:
        raise AppError(422, "empty_file", "The file is empty.")
    if len(data) > max_bytes:
        raise AppError(413, "file_too_large", f"Images can be at most {settings.MAX_UPLOAD_SIZE_MB} MB.")

    extension = _detect_image_extension(data[:16])
    if extension is None:
        raise AppError(415, "unsupported_file_type", "Upload a PNG, JPG or WEBP image.")

    target_dir = _upload_root() / folder
    target_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{extension}"
    (target_dir / filename).write_bytes(data)
    return f"{PUBLIC_PREFIX}{folder}/{filename}"


def delete_upload(url: str | None) -> None:
    """Delete a previous file; does nothing if it is missing or outside uploads/."""
    if not url or not url.startswith(PUBLIC_PREFIX):
        return
    root = _upload_root()
    path = (root / url[len(PUBLIC_PREFIX) :]).resolve()
    if root in path.parents and path.is_file():
        path.unlink(missing_ok=True)
