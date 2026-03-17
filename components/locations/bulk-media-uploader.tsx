"use client";

import { useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { useDropzone } from "react-dropzone";
import {
  Upload,
  Loader2,
  Check,
  AlertCircle,
  Trash2,
  FileUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { uploadMediaToGoogleAction } from "@/app/actions/media";
import { logError } from "@/lib/logger";

type UploadStatus = "idle" | "uploading" | "success" | "error";

interface ExtendedFile {
  id: string;
  file: File;
  preview: string;
  status: UploadStatus;
  error?: string;
}

interface BulkMediaUploaderProps {
  locationId: string;
  category: "ADDITIONAL" | "EXTERIOR" | "INTERIOR" | "PRODUCT";
  onUploadComplete?: () => void;
  trigger?: React.ReactNode;
}

export function BulkMediaUploader({
  locationId,
  category,
  onUploadComplete,
  trigger,
}: BulkMediaUploaderProps): React.ReactElement {
  const t = useTranslations("media");
  const tu = useTranslations("mediaUploader");

  const [isOpen, setIsOpen] = useState(false);
  const [files, setFiles] = useState<ExtendedFile[]>([]);
  const [isUploadingAll, setIsUploadingAll] = useState(false);
  const [_globalError, setGlobalError] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    setGlobalError(null);

    const newFiles: ExtendedFile[] = acceptedFiles.map((file) => ({
      id: crypto.randomUUID(),
      file,
      preview: URL.createObjectURL(file), // Using URL.createObjectURL for better performance with many files
      status: "idle",
    }));

    setFiles((prev) => [...prev, ...newFiles].slice(0, 50));
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
    },
    maxFiles: 50,
    multiple: true,
  });

  const removeFile = (id: string): void => {
    setFiles((prev) => {
      const filtered = prev.filter((f) => f.id !== id);
      const removed = prev.find((f) => f.id === id);
      if (removed) URL.revokeObjectURL(removed.preview);
      return filtered;
    });
  };

  const handleUploadAll = async (): Promise<void> => {
    const filesToUpload = files.filter(
      (f) => f.status === "idle" || f.status === "error",
    );
    if (filesToUpload.length === 0) return;

    setIsUploadingAll(true);
    setGlobalError(null);

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < filesToUpload.length; i++) {
      const extendedFile = filesToUpload[i];

      // Update status to uploading
      setFiles((prev) =>
        prev.map((f) =>
          f.id === extendedFile.id ? { ...f, status: "uploading" } : f,
        ),
      );

      try {
        // Convert file to base64
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (): void => {
            const result = reader.result as string;
            resolve(result.split(",")[1] ?? "");
          };
          reader.onerror = reject;
          reader.readAsDataURL(extendedFile.file);
        });

        const result = await uploadMediaToGoogleAction({
          locationId,
          category,
          base64Data,
          mimeType:
            extendedFile.file.type === "image/png" ? "image/png" : "image/jpeg",
        });

        if (!result.success) {
          throw new Error(result.error ?? "Upload failed");
        }

        setFiles((prev) =>
          prev.map((f) =>
            f.id === extendedFile.id ? { ...f, status: "success" } : f,
          ),
        );
        successCount++;
      } catch (err) {
        logError("Bulk upload error for file:", err, {
          fileName: extendedFile.file.name,
        });
        const errorMessage =
          err instanceof Error ? err.message : "Upload failed";
        setFiles((prev) =>
          prev.map((f) =>
            f.id === extendedFile.id
              ? { ...f, status: "error", error: errorMessage }
              : f,
          ),
        );
        failCount++;
      }
    }

    setIsUploadingAll(false);

    if (failCount > 0) {
      toast.error(t("some_uploads_failed"), {
        description: `${successCount} success, ${failCount} failed.`,
      });
    } else {
      toast.success(t("upload_complete"));
      // Close after a delay if all succeeded
      setTimeout(() => {
        setIsOpen(false);
        setFiles([]);
        window.location.reload();
        onUploadComplete?.();
      }, 2000);
    }
  };

  const clearCompleted = (): void => {
    setFiles((prev) => {
      const remaining = prev.filter((f) => f.status !== "success");
      prev
        .filter((f) => f.status === "success")
        .forEach((f) => URL.revokeObjectURL(f.preview));
      return remaining;
    });
  };

  const _uploadingCount = files.filter((f) => f.status === "uploading").length;
  const successCount = files.filter((f) => f.status === "success").length;
  const totalCount = files.length;
  const idleCount = files.filter(
    (f) => f.status === "idle" || f.status === "error",
  ).length;

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!isUploadingAll) {
          setIsOpen(open);
          if (!open) {
            // Cleanup previews
            files.forEach((f) => URL.revokeObjectURL(f.preview));
            setFiles([]);
          }
        }
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="outline" className="gap-2">
            <FileUp className="h-4 w-4" />
            {t("bulk_upload")}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden bg-zinc-950 border-zinc-800">
        <DialogHeader className="p-6 pb-2">
          <DialogTitle className="flex items-center justify-between">
            <span>{t("bulk_upload")}</span>
            {totalCount > 0 && (
              <span className="text-sm font-normal text-zinc-500">
                {t("files_selected", { count: totalCount })}
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 pt-2 space-y-4">
          {/* Upload Area */}
          {files.length === 0 && (
            <div
              {...getRootProps()}
              className={cn(
                "relative cursor-pointer rounded-xl border-2 border-dashed p-12 transition-all min-h-[300px] flex items-center justify-center",
                isDragActive
                  ? "border-primary bg-primary/5"
                  : "border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900/50",
              )}
            >
              <input {...getInputProps()} />
              <div className="flex flex-col items-center gap-4 text-center">
                <div className="rounded-full bg-zinc-900 p-4 border border-zinc-800">
                  <Upload className="h-8 w-8 text-zinc-400" />
                </div>
                <div>
                  <p className="font-medium text-white text-lg">
                    {tu("drag_drop_multiple")}
                  </p>
                  <p className="text-sm text-zinc-500 mt-2">
                    {tu("max_files_hint")}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Progress Bar for All */}
          {isUploadingAll && (
            <div className="space-y-2 py-2">
              <div className="flex justify-between text-xs text-zinc-400">
                <span>
                  {t("uploading_files", {
                    current: successCount + 1,
                    total: totalCount,
                  })}
                </span>
                <span>{Math.round((successCount / totalCount) * 100)}%</span>
              </div>
              <Progress
                value={(successCount / totalCount) * 100}
                className="h-1"
              />
            </div>
          )}

          {/* Preview Grid */}
          {files.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {files.map((extendedFile) => (
                <div
                  key={extendedFile.id}
                  className={cn(
                    "group relative aspect-square rounded-lg border overflow-hidden transition-all",
                    extendedFile.status === "uploading"
                      ? "border-amber-500/50"
                      : extendedFile.status === "success"
                        ? "border-green-500/50"
                        : extendedFile.status === "error"
                          ? "border-red-500/50"
                          : "border-zinc-800",
                  )}
                >
                  <img
                    src={extendedFile.preview}
                    alt="Preview"
                    className={cn(
                      "h-full w-full object-cover transition-opacity",
                      extendedFile.status === "uploading" && "opacity-50",
                    )}
                  />

                  {/* Status Overlays */}
                  {extendedFile.status === "uploading" && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
                    </div>
                  )}
                  {extendedFile.status === "success" && (
                    <div className="absolute inset-0 flex items-center justify-center bg-green-500/10">
                      <div className="bg-green-500 rounded-full p-1">
                        <Check className="h-4 w-4 text-white" />
                      </div>
                    </div>
                  )}
                  {extendedFile.status === "error" && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-500/10 p-2 text-center">
                      <AlertCircle className="h-5 w-5 text-red-500 mb-1" />
                      <span className="text-[10px] text-red-400 line-clamp-2">
                        {extendedFile.error}
                      </span>
                    </div>
                  )}

                  {/* Remove Button (only for non-uploading/non-success) */}
                  {extendedFile.status !== "uploading" &&
                    extendedFile.status !== "success" &&
                    !isUploadingAll && (
                      <button
                        onClick={() => removeFile(extendedFile.id)}
                        className="absolute top-1 right-1 p-1.5 rounded-md bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                </div>
              ))}

              {/* Add more button in grid */}
              {!isUploadingAll && files.length < 50 && (
                <div
                  {...getRootProps()}
                  className="aspect-square flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900/50 cursor-pointer"
                >
                  <input {...getInputProps()} />
                  <Upload className="h-5 w-5 text-zinc-500 mb-2" />
                  <span className="text-[10px] text-zinc-500 font-medium">
                    Add More
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="p-6 border-t border-zinc-900 bg-zinc-950/50">
          <div className="flex flex-col w-full gap-4">
            {totalCount > 0 && !isUploadingAll && successCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearCompleted}
                className="self-center text-zinc-500 hover:text-white"
              >
                {t("clear_completed")}
              </Button>
            )}

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1 bg-transparent border-zinc-800 text-zinc-400 hover:text-white"
                onClick={() => setIsOpen(false)}
                disabled={isUploadingAll}
              >
                {tu("cancel")}
              </Button>
              <Button
                className="flex-1 gap-2 bg-primary text-black hover:bg-primary/90"
                onClick={() => void handleUploadAll()}
                disabled={idleCount === 0 || isUploadingAll}
              >
                {isUploadingAll ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t("uploading_files", {
                      current: successCount + 1,
                      total: totalCount,
                    })}
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    {t("upload_all")}
                  </>
                )}
              </Button>
            </div>
            <p className="text-[10px] text-zinc-600 text-center">
              {tu("sequential_upload_note")}
            </p>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
