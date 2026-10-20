"use client";

import { useState, useRef, useTransition } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  CustomSelectContent as SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { resizeImageForGoogle, ResizeImageError } from "../_lib/resize-image";
import { uploadPhotoToGoogle } from "@/app/actions/media";
import type { MediaRow } from "./types";

interface UploadDialogProps {
  locationId: string;
  isOpen: boolean;
  onClose: () => void;
  onPhotoUploaded: (newMedia: MediaRow) => void;
}

type UploadCategory =
  | "ADDITIONAL"
  | "INTERIOR"
  | "EXTERIOR"
  | "FOOD_AND_DRINK"
  | "MENU"
  | "AT_WORK"
  | "TEAMS";

const UPLOAD_CATEGORIES: Array<{
  value: UploadCategory;
  labelKey: string;
}> = [
  { value: "ADDITIONAL", labelKey: "category_additional" },
  { value: "EXTERIOR", labelKey: "category_exterior" },
  { value: "INTERIOR", labelKey: "category_interior" },
  { value: "FOOD_AND_DRINK", labelKey: "category_food_and_drink" },
  { value: "MENU", labelKey: "category_menu" },
  { value: "AT_WORK", labelKey: "category_at_work" },
  { value: "TEAMS", labelKey: "category_teams" },
];

interface QueueItem {
  id: string;
  file: File;
  previewUrl: string;
  status: "pending" | "resizing" | "uploading" | "success" | "processing" | "error";
  error?: string;
  category: UploadCategory;
  description: string;
}

const DESCRIPTION_MAX = 300;

export function UploadDialog({
  locationId,
  isOpen,
  onClose,
  onPhotoUploaded,
}: UploadDialogProps): React.JSX.Element {
  const t = useTranslations("media_tab");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [category, setCategory] = useState<UploadCategory>("ADDITIONAL");
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [, startTransition] = useTransition();

  // Reset state on close
  const handleOpenChange = (open: boolean): void => {
    if (!open && !isProcessing) {
      // Cleanup object URLs
      for (const item of queue) {
        URL.revokeObjectURL(item.previewUrl);
      }
      setQueue([]);
      setIsDragging(false);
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

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>): void => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>): void => {
    e.preventDefault();
    e.stopPropagation();
    if (!isProcessing) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>): void => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>): void => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (!isProcessing && e.dataTransfer.files) {
      handleFilesSelected(e.dataTransfer.files);
    }
  };

  const isEditable = (item: QueueItem): boolean =>
    !isProcessing && (item.status === "pending" || item.status === "error");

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
      if (current.status === "success" || current.status === "processing") continue;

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

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="bg-zinc-950 border-zinc-800 text-white max-w-xl sm:max-h-[85vh] flex flex-col p-6">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-lg font-semibold text-white">
            {t("upload_dialog_title")}
          </DialogTitle>
          <DialogDescription className="text-xs text-zinc-400">
            {t("upload_dialog_desc")}
          </DialogDescription>
        </DialogHeader>

        {/* Category Selector */}
        <div className="space-y-1.5 py-2">
          <label className="text-xs font-medium text-zinc-300">
            {t("default_category")}
          </label>
          <Select
            value={category}
            onValueChange={(val) =>
              handleDefaultCategoryChange(val as UploadCategory)
            }
            disabled={isProcessing}
          >
            <SelectTrigger className="w-full bg-zinc-900 border-zinc-800 text-zinc-200">
              <SelectValue placeholder={t("select_category")} />
            </SelectTrigger>
            <SelectContent className="bg-zinc-900 border-zinc-800 text-zinc-200">
              {UPLOAD_CATEGORIES.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>
                  {t(cat.labelKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Drag & Drop File Picker */}
        <div
          onClick={() => !isProcessing && fileInputRef.current?.click()}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors",
            isDragging
              ? "border-primary bg-primary/10"
              : "border-zinc-800 hover:border-zinc-700 bg-zinc-900/40",
          )}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => handleFilesSelected(e.target.files)}
            disabled={isProcessing}
          />
          <UploadCloud className="h-8 w-8 mx-auto text-zinc-400 mb-2" />
          <p className="text-xs font-medium text-zinc-200">
            {t("drag_drop_text")}
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">
            {t("file_requirements")}
          </p>
        </div>

        {/* Queue List */}
        {queue.length > 0 && (
          <div className="flex-1 overflow-y-auto max-h-80 space-y-2 pe-1 my-2 scrollbar-thin">
            {queue.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-3 p-2.5 rounded-lg bg-zinc-900/70 border border-zinc-800/80 text-xs"
              >
                {/* Thumbnail */}
                <div className="relative w-10 h-10 rounded bg-zinc-800 shrink-0 overflow-hidden">
                  <Image
                    src={item.previewUrl}
                    alt={item.file.name}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-zinc-200 truncate">
                    {item.file.name}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    {Math.round(item.file.size / 1024)} KB
                  </p>
                  {item.error && (
                    <p className="text-[11px] text-red-400 truncate mt-0.5">
                      {item.error}
                    </p>
                  )}
                  <div className="mt-2 space-y-1.5">
                    <Select
                      value={item.category}
                      onValueChange={(val) =>
                        updateItem(item.id, { category: val as UploadCategory })
                      }
                      disabled={!isEditable(item)}
                    >
                      <SelectTrigger
                        aria-label={t("photo_category")}
                        className="h-8 w-full bg-zinc-900 border-zinc-800 text-sm sm:text-xs text-zinc-200"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-900 border-zinc-800 text-zinc-200">
                        {UPLOAD_CATEGORIES.map((cat) => (
                          <SelectItem key={cat.value} value={cat.value}>
                            {t(cat.labelKey)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <input
                      type="text"
                      value={item.description}
                      maxLength={DESCRIPTION_MAX}
                      onChange={(e) =>
                        updateItem(item.id, { description: e.target.value })
                      }
                      disabled={!isEditable(item)}
                      placeholder={t("photo_description_placeholder")}
                      aria-label={t("photo_description")}
                      className="h-8 w-full rounded-md border border-zinc-800 bg-zinc-900 px-2.5 text-sm sm:text-xs text-zinc-200 placeholder:text-zinc-500 disabled:opacity-60"
                    />
                  </div>
                </div>

                {/* Status indicator */}
                <div className="shrink-0 flex items-center gap-2">
                  {item.status === "pending" && (
                    <span className="text-[11px] text-zinc-400">
                      {t("status_pending")}
                    </span>
                  )}
                  {item.status === "resizing" && (
                    <span className="text-[11px] text-amber-400 flex items-center gap-1.5">
                      <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                      <span>{t("step_resizing")}</span>
                    </span>
                  )}
                  {item.status === "uploading" && (
                    <span className="text-[11px] text-primary flex items-center gap-1.5">
                      <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                      <span>{t("step_uploading")}</span>
                    </span>
                  )}
                  {item.status === "processing" && (
                    <span className="text-[11px] text-amber-300 flex items-center gap-1.5 max-w-[220px] text-end leading-tight">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span>{t("step_processing")}</span>
                    </span>
                  )}
                  {item.status === "success" && (
                    <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      <span>{t("step_done")}</span>
                    </span>
                  )}
                  {item.status === "error" && (
                    <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
                  )}

                  {!isProcessing &&
                    item.status !== "success" &&
                    item.status !== "processing" && (
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="text-zinc-500 hover:text-zinc-300 p-1"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                </div>
              </div>
            ))}
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-zinc-800/80">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleOpenChange(false)}
            disabled={isProcessing}
            className="border-zinc-800 text-zinc-300 hover:text-white"
          >
            {completedCount > 0 && pendingCount === 0
              ? t("close")
              : t("cancel")}
          </Button>

          {pendingCount > 0 && (
            <Button
              type="button"
              size="sm"
              onClick={handleStartUpload}
              disabled={isProcessing}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium gap-1.5"
            >
              {isProcessing && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{t("start_upload", { count: pendingCount })}</span>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
