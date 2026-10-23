"use client";

import { useState, type RefObject } from "react";
import { UploadCloud } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

interface UploadDropZoneProps {
  fileInputRef: RefObject<HTMLInputElement | null>;
  isProcessing: boolean;
  onFilesSelected: (files: FileList | null) => void;
}

export function UploadDropZone({
  fileInputRef,
  isProcessing,
  onFilesSelected,
}: UploadDropZoneProps): React.JSX.Element {
  const t = useTranslations("media_tab");
  const [isDragging, setIsDragging] = useState(false);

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
      onFilesSelected(e.dataTransfer.files);
    }
  };

  return (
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
          : "border-ui-3 hover:border-ui-4 bg-ui-2/40",
      )}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(e) => onFilesSelected(e.target.files)}
        disabled={isProcessing}
      />
      <UploadCloud className="h-8 w-8 mx-auto text-ui-7 mb-2" />
      <p className="text-xs font-medium text-ui-9">{t("drag_drop_text")}</p>
      <p className="text-caption text-ui-6 mt-1">
        {t("file_requirements")}
      </p>
    </div>
  );
}
