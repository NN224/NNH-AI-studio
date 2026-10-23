"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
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
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { MediaRow } from "../types";
import { UPLOAD_CATEGORIES } from "./upload-constants";
import type { UploadCategory } from "./upload-types";
import { useUploadQueue } from "./use-upload-queue";
import { UploadDropZone } from "./upload-drop-zone";
import { UploadQueueItem } from "./upload-queue-item";

interface UploadDialogProps {
  locationId: string;
  isOpen: boolean;
  onClose: () => void;
  onPhotoUploaded: (newMedia: MediaRow) => void;
}

export function UploadDialog({
  locationId,
  isOpen,
  onClose,
  onPhotoUploaded,
}: UploadDialogProps): React.JSX.Element {
  const t = useTranslations("media_tab");
  const {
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
  } = useUploadQueue(locationId, onPhotoUploaded, onClose);

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="bg-ui-1 border-ui-3 text-ui-12 max-w-xl sm:max-h-[85vh] flex flex-col p-6">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-lg font-semibold text-ui-12">
            {t("upload_dialog_title")}
          </DialogTitle>
          <DialogDescription className="text-xs text-ui-7">
            {t("upload_dialog_desc")}
          </DialogDescription>
        </DialogHeader>

        {/* Category Selector */}
        <div className="space-y-1.5 py-2">
          <label className="text-xs font-medium text-ui-8">
            {t("default_category")}
          </label>
          <Select
            value={category}
            onValueChange={(val) =>
              handleDefaultCategoryChange(val as UploadCategory)
            }
            disabled={isProcessing}
          >
            <SelectTrigger className="w-full bg-ui-2 border-ui-3 text-ui-9">
              <SelectValue placeholder={t("select_category")} />
            </SelectTrigger>
            <SelectContent className="bg-ui-2 border-ui-3 text-ui-9">
              {UPLOAD_CATEGORIES.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>
                  {t(cat.labelKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Drag & Drop File Picker */}
        <UploadDropZone
          fileInputRef={fileInputRef}
          isProcessing={isProcessing}
          onFilesSelected={handleFilesSelected}
        />

        {/* Queue List */}
        {queue.length > 0 && (
          <div className="flex-1 overflow-y-auto max-h-80 space-y-2 pe-1 my-2 scrollbar-thin">
            {queue.map((item) => (
              <UploadQueueItem
                key={item.id}
                item={item}
                isProcessing={isProcessing}
                onUpdate={updateItem}
                onRemove={removeItem}
              />
            ))}
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-ui-3/80">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleOpenChange(false)}
            disabled={isProcessing}
            className="border-ui-3 text-ui-8 hover:text-ui-12"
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
