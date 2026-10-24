"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useDropzone } from "react-dropzone";
import { Camera, Upload, X, Loader2, Check, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { uploadBrandingPhotoAction } from "@/app/actions/media";
import { logError } from "@/lib/logger";

type MediaCategory =
  | "COVER"
  | "PROFILE"
  | "LOGO"
  | "EXTERIOR"
  | "INTERIOR"
  | "PRODUCT"
  | "ADDITIONAL";

interface MediaUploaderProps {
  locationId: string;
  category: MediaCategory;
  currentImageUrl?: string | null;
  onUploadComplete?: () => void;
  trigger?: React.ReactNode;
  title?: string;
  description?: string;
  aspectRatio?: "square" | "video" | "auto";
  minWidth?: number;
  minHeight?: number;
}

export function MediaUploader({
  locationId,
  category,
  currentImageUrl,
  onUploadComplete,
  trigger,
  title,
  description,
  aspectRatio = "auto",
  minWidth = 250,
  minHeight = 250,
}: MediaUploaderProps): React.ReactElement {
  const router = useRouter();
  const t = useTranslations("mediaUploader");
  const dialogTitle = title ?? t("upload_image");
  const uploadDescription = description ?? t("drag_and_drop");
  const [isOpen, setIsOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      setError(null);
      const selectedFile = acceptedFiles[0];

      if (selectedFile === undefined) return;

      // Validate file type
      if (selectedFile.type.startsWith("image/") === false) {
        setError(t("error_invalid_type"));
        return;
      }

      // Validate file size (max 5MB)
      if (selectedFile.size > 5 * 1024 * 1024) {
        setError(t("error_file_size"));
        return;
      }

      // Create preview
      const reader = new FileReader();
      reader.onload = (): void => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
      setFile(selectedFile);
    },
    [t],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
    },
    maxFiles: 1,
    multiple: false,
  });

  const handleUpload = async (): Promise<void> => {
    if (
      file === null ||
      file === undefined ||
      preview === null ||
      preview === undefined
    )
      return;

    setIsUploading(true);
    setError(null);

    try {
      // Convert to base64 (remove data:image/...;base64, prefix)
      const base64Data = preview.split(",")[1];
      const kind: "LOGO" | "COVER" = category === "COVER" ? "COVER" : "LOGO";

      const result = await uploadBrandingPhotoAction({
        locationId,
        kind,
        base64Data,
        mimeType: file.type === "image/png" ? "image/png" : "image/jpeg",
      });

      if ((result.success ?? false) !== true) {
        throw new Error(
          (result.error ?? "").trim() !== ""
            ? (result.error as string)
            : t("error_upload_failed"),
        );
      }

      toast.success(t("image_uploaded"), {
        description: result.data?.url ? undefined : t("google_processing_note"),
      });

      setIsOpen(false);
      setPreview(null);
      setFile(null);

      router.refresh();
      onUploadComplete?.();
    } catch (err) {
      logError("Upload error:", err);
      setError(err instanceof Error ? err.message : t("error_upload_failed"));
      toast.error(t("error_upload_failed"), {
        description: err instanceof Error ? err.message : t("error_try_again"),
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleCancel = (): void => {
    setPreview(null);
    setFile(null);
    setError(null);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger !== undefined && trigger !== null ? (
          trigger
        ) : (
          <Button variant="ghost" size="icon-xs">
            <Camera className="h-4 w-4" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{dialogTitle}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Current Image */}
          {(currentImageUrl ?? "").trim() !== "" &&
            (preview === null || preview === undefined) && (
              <div className="space-y-2">
                <p className="text-sm text-ui-6">{t("current_image")}</p>
                <div
                  className={cn(
                    "relative overflow-hidden rounded-lg border border-ui-4 bg-ui-3",
                    aspectRatio === "square" && "aspect-square max-w-[200px]",
                    aspectRatio === "video" && "aspect-video",
                  )}
                >
                  <img
                    src={currentImageUrl ?? ""}
                    alt={t("alt_current")}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            )}

          {/* Upload Area */}
          {preview === null || preview === undefined ? (
            <div
              {...getRootProps()}
              className={cn(
                "relative cursor-pointer rounded-xl border-2 border-dashed p-8 transition-all",
                isDragActive
                  ? "border-primary bg-primary/5"
                  : "border-ui-4 hover:border-ui-5 hover:bg-ui-3/50",
              )}
            >
              <input {...getInputProps()} />
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="rounded-full bg-ui-3 p-3">
                  <Upload className="h-6 w-6 text-ui-7" />
                </div>
                <div>
                  <p className="font-medium text-ui-12">{uploadDescription}</p>
                  <p className="text-sm text-ui-6 mt-1">
                    {t("file_requirements")}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t("min_dimensions", { minWidth, minHeight })}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* Preview */
            <div className="space-y-4">
              <div
                className={cn(
                  "relative overflow-hidden rounded-xl border border-ui-4",
                  aspectRatio === "square" && "aspect-square",
                  aspectRatio === "video" && "aspect-video",
                )}
              >
                <img
                  src={preview}
                  alt={t("alt_preview")}
                  className="h-full w-full object-cover"
                />
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className="absolute top-2 end-2"
                  onClick={() => void handleCancel()}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {file !== null && file !== undefined && (
                <p className="text-sm text-ui-7 truncate">
                  {file.name} ({(file.size / 1024).toFixed(0)} KB)
                </p>
              )}
            </div>
          )}

          {/* Error */}
          {(error ?? "").trim() !== "" && (
            <Card
              size="compact"
              className="flex-row items-center gap-2 bg-danger-bg/10 border-danger-border/20 text-sm text-danger"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </Card>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setIsOpen(false)}
              disabled={isUploading}
            >
              {t("cancel")}
            </Button>
            <Button
              className="flex-1"
              onClick={() => void handleUpload()}
              disabled={
                preview === null || preview === undefined || isUploading
              }
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t("uploading")}
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  {t("upload_to_google")}
                </>
              )}
            </Button>
          </div>

          {/* Info */}
          <p className="text-xs text-ui-6 text-center">
            {t("google_delay_hint")}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
