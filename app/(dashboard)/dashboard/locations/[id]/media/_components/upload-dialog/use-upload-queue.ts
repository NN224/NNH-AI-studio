"use client";

import { useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { resizeImageForGoogle, ResizeImageError } from "../../_lib/resize-image";
import { uploadPhotoToGoogle } from "@/app/actions/media";
import type { MediaRow } from "../types";
import type { QueueItem, UploadCategory } from "./upload-types";

export function useUploadQueue(
  locationId: string,
  onPhotoUploaded: (newMedia: MediaRow) => void,
  onClose: () => void,
) {
  const t = useTranslations("media_tab");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [category, setCategory] = useState<UploadCategory>("ADDITIONAL");
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [, startTransition] = useTransition();

  // Reset state on close
  const handleOpenChange = (open: boolean): void => {
    if (!open && !isProcessing) {
      // Cleanup object URLs
      for (const item of queue) {
        URL.revokeObjectURL(item.previewUrl);
      }
      setQueue([]);
      onClose();
    }
  };

  const handleFilesSelected = (files: FileList | null): void => {
    if (!files || files.length === 0) return;

    const newItems: QueueItem[] = Array.from(files).map((file) => ({
      id: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file),
      status: "pending",
      category,
      description: "",
    }));

    setQueue((prev) => [...prev, ...newItems]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const updateItem = (
    id: string,
    patch: Partial<Pick<QueueItem, "category" | "description">>,
  ): void => {
    setQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  // The top selector is the default for new photos and re-labels the ones
  // not uploaded yet, so one choice still covers a whole batch.
  const handleDefaultCategoryChange = (value: UploadCategory): void => {
    setCategory(value);
    setQueue((prev) =>
      prev.map((item) =>
        item.status === "pending" || item.status === "error"
          ? { ...item, category: value }
          : item,
      ),
    );
  };

  const removeItem = (id: string): void => {
    if (isProcessing) return;
    setQueue((prev) => {
      const item = prev.find((i) => i.id === id);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleStartUpload = async (): Promise<void> => {
    if (queue.length === 0 || isProcessing) return;
    setIsProcessing(true);

    for (let i = 0; i < queue.length; i++) {
      const current = queue[i];
      if (current.status === "success" || current.status === "processing")
        continue;

      // Step 1: Resizing
      setQueue((prev) =>
        prev.map((item, idx) =>
          idx === i ? { ...item, status: "resizing", error: undefined } : item,
        ),
      );

      let resized;
      try {
        resized = await resizeImageForGoogle(current.file);
      } catch (err) {
        let errorMsg = t("status_error");
        if (err instanceof ResizeImageError) {
          errorMsg = t(err.code);
        } else if (err instanceof Error) {
          errorMsg = err.message;
        }
        setQueue((prev) =>
          prev.map((item, idx) =>
            idx === i ? { ...item, status: "error", error: errorMsg } : item,
          ),
        );
        continue;
      }

      // Step 2: Uploading to Google directly via Server Action
      setQueue((prev) =>
        prev.map((item, idx) =>
          idx === i ? { ...item, status: "uploading" } : item,
        ),
      );

      try {
        const description = current.description.trim();
        const res = await uploadPhotoToGoogle({
          locationId,
          category: current.category,
          base64Data: resized.base64Data,
          mimeType: resized.mimeType,
          ...(description !== "" ? { description } : {}),
        });

        if (res.success && res.data?.media === null) {
          // Uploaded; Google is still processing, it shows after the next sync.
          setQueue((prev) =>
            prev.map((item, idx) =>
              idx === i ? { ...item, status: "processing" } : item,
            ),
          );
        } else if (res.success && res.data?.media) {
          const created = res.data.media;
          setQueue((prev) =>
            prev.map((item, idx) =>
              idx === i ? { ...item, status: "success" } : item,
            ),
          );

          startTransition(() => {
            onPhotoUploaded({
              id: created.id,
              googleMediaId: created.googleMediaId,
              googleUrl: created.googleUrl,
              category: created.category,
              mediaFormat: created.mediaFormat,
              description: created.description,
              createdAt:
                created.createdAt instanceof Date
                  ? created.createdAt.toISOString()
                  : String(created.createdAt),
            });
          });
        } else {
          const errorMsg = res.error || t("upload_failed_fallback");
          setQueue((prev) =>
            prev.map((item, idx) =>
              idx === i ? { ...item, status: "error", error: errorMsg } : item,
            ),
          );
        }
      } catch (uploadErr) {
        const errorMsg =
          uploadErr instanceof Error
            ? uploadErr.message
            : t("upload_unexpected_error");
        setQueue((prev) =>
          prev.map((item, idx) =>
            idx === i ? { ...item, status: "error", error: errorMsg } : item,
          ),
        );
      }
    }

    setIsProcessing(false);
  };

  const completedCount = queue.filter(
    (i) => i.status === "success" || i.status === "processing",
  ).length;
  const pendingCount = queue.filter(
    (i) => i.status === "pending" || i.status === "error",
  ).length;

  return {
    t,
    category,
    queue,
    isProcessing,
    fileInputRef,
    handleOpenChange,
    handleFilesSelected,
    updateItem,
    handleDefaultCategoryChange,
    removeItem,
    handleStartUpload,
    completedCount,
    pendingCount,
  };
}
