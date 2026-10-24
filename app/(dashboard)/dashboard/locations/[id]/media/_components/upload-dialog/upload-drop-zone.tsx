"use client";

import { useState, type RefObject } from "react";
import { UploadCloud } from "lucide-react";
import { Input } from "@/components/ui/input";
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
        "border-2 border-dashed rounded-lg p-5 text-center cursor-pointer transition-colors",
        isDragging ? "border-ring bg-accent" : "border-border hover:bg-accent",
      )}
    >
      <Input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(e) => onFilesSelected(e.target.files)}
        disabled={isProcessing}
      />
      <UploadCloud className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
      <p className="text-xs font-medium text-foreground">
        {t("drag_drop_text")}
      </p>
      <p className="text-caption text-muted-foreground mt-1">
        {t("file_requirements")}
      </p>
    </div>
  );
}
