"use client";

import { useState, useRef } from "react";
import { Camera, Upload, X, Loader2, Check, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface MediaUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  locationId: string;
  type: "logo" | "cover";
  currentImageUrl?: string | null;
  onSuccess?: () => void;
}

export function MediaUploadModal({
  isOpen,
  onClose,
  locationId,
  type,
  currentImageUrl,
  onSuccess,
}: MediaUploadModalProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isLogo = type === "logo";
  const category = isLogo ? "PROFILE" : "COVER";

  const handleFileSelect = (selectedFile: File) => {
    // Validate file type
    if (!selectedFile.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    // Validate file size (max 5MB)
    if (selectedFile.size > 5 * 1024 * 1024) {
      toast.error("File size must be less than 5MB");
      return;
    }

    setFile(selectedFile);
    
    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
    };
    reader.readAsDataURL(selectedFile);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", category);

      const response = await fetch(`/api/google/locations/${locationId}/media`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Upload failed");
      }

      toast.success(data.message || "Upload successful!");
      onSuccess?.();
      handleClose();

    } catch (error) {
      console.error("Upload error:", error);
      toast.error(error instanceof Error ? error.message : "Failed to upload");
    } finally {
      setIsUploading(false);
    }
  };

  const handleClose = () => {
    setPreview(null);
    setFile(null);
    setDragActive(false);
    onClose();
  };

  const clearSelection = () => {
    setPreview(null);
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md bg-zinc-900 border-zinc-800">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Camera className="h-5 w-5 text-primary" />
            {isLogo ? "Upload Logo" : "Upload Cover Photo"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Current Image */}
          {currentImageUrl && !preview && (
            <div className="space-y-2">
              <p className="text-xs text-zinc-500">Current {isLogo ? "logo" : "cover"}</p>
              <div className={cn(
                "overflow-hidden rounded-lg border border-zinc-800",
                isLogo ? "w-20 h-20" : "w-full aspect-video"
              )}>
                <img
                  src={currentImageUrl}
                  alt={`Current ${type}`}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          )}

          {/* Upload Area */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              "relative cursor-pointer rounded-xl border-2 border-dashed transition-all",
              isLogo ? "aspect-square max-w-[200px] mx-auto" : "aspect-video",
              dragActive
                ? "border-primary bg-primary/10"
                : "border-zinc-700 hover:border-zinc-600 bg-zinc-800/50",
              preview && "border-primary"
            )}
          >
            {preview ? (
              <>
                <img
                  src={preview}
                  alt="Preview"
                  className="h-full w-full object-cover rounded-lg"
                />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    clearSelection();
                  }}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
                <Upload className={cn(
                  "mb-2 text-zinc-500",
                  isLogo ? "h-8 w-8" : "h-10 w-10"
                )} />
                <p className="text-sm font-medium text-zinc-300">
                  Drop image here or click to browse
                </p>
                <p className="text-xs text-zinc-500 mt-1">
                  {isLogo ? "Square, min 250×250px" : "Wide, min 1080×608px"}
                </p>
                <p className="text-xs text-zinc-600 mt-1">
                  JPG, PNG • Max 5MB
                </p>
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              if (e.target.files?.[0]) {
                handleFileSelect(e.target.files[0]);
              }
            }}
            className="hidden"
          />

          {/* Info */}
          <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 border border-amber-500/20 p-3">
            <AlertCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-xs text-zinc-400">
              Changes may take 24-48 hours to appear on Google. Google may also select a different image based on quality.
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={isUploading}
              className="flex-1 border-zinc-700"
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpload}
              disabled={!file || isUploading}
              className="flex-1 gap-2"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  Upload
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
