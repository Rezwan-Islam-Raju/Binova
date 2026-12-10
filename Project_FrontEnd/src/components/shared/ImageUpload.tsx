"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { alertErrorClass, dangerButtonClass, secondaryButtonClass, toastError, toastSuccess } from "@/components/ui";
import { ApiError } from "@/lib/errors";
import { cn } from "@/lib/utils";

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_BYTES = 2 * 1024 * 1024;

export function normalizeUploadUrl(raw?: string | null): string | null {
  if (!raw) return null;
  if (raw.startsWith("/uploads/")) return raw;
  if (raw.startsWith("http://") || raw.startsWith("https://")) return null;
  return `/uploads/${raw.replace(/^\/+/, "")}`;
}

export function ImageUpload({
  imageUrl,
  alt,
  onUpload,
  onDelete,
  disabled = false,
  className,
}: {
  imageUrl?: string | null;
  alt: string;
  onUpload: (file: File) => Promise<void>;
  onDelete?: () => Promise<void>;
  disabled?: boolean;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const resolvedUrl = normalizeUploadUrl(imageUrl);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError(null);
    if (!ALLOWED_TYPES.has(file.type)) {
      const msg = "Only PNG, JPG, and WEBP images are allowed.";
      setError(msg);
      toastError(msg);
      return;
    }
    if (file.size > MAX_BYTES) {
      const msg = "Image file must be 2 MB or smaller.";
      setError(msg);
      toastError(msg);
      return;
    }

    setBusy(true);
    try {
      await onUpload(file);
      toastSuccess("Image uploaded.");
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.status === 413
            ? "Image is too large (max 2 MB)."
            : err.status === 415
              ? "Unsupported image type. Use PNG, JPG, or WEBP."
              : err.message
          : "Could not upload image.";
      setError(msg);
      toastError(msg);
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    if (!onDelete || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onDelete();
      toastSuccess("Image removed.");
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Could not remove image.";
      setError(msg);
      toastError(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cn("grid gap-3", className)}>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden border border-sb-border bg-sb-elevated">
          {resolvedUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={resolvedUrl} alt={alt} className="h-full w-full object-cover" />
          ) : (
            <ImagePlus className="h-6 w-6 text-sb-muted" aria-hidden />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            disabled={disabled || busy}
            className="sr-only"
            aria-label={`Upload ${alt}`}
          />
          <button
            type="button"
            disabled={disabled || busy}
            onClick={() => inputRef.current?.click()}
            className={secondaryButtonClass}
          >
            <ImagePlus className="h-4 w-4" />
            {busy ? "Working…" : resolvedUrl ? "Replace image" : "Upload image"}
          </button>

          {resolvedUrl && onDelete ? (
            <button
              type="button"
              disabled={disabled || busy}
              onClick={handleRemove}
              className={dangerButtonClass}
            >
              <Trash2 className="h-4 w-4" />
              Remove
            </button>
          ) : null}
        </div>
      </div>

      <p className="m-0 text-xs text-sb-muted">PNG, JPG, or WEBP up to 2 MB.</p>
      {error ? (
        <p role="alert" className={alertErrorClass}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
