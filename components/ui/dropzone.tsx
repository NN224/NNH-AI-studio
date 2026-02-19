// components/ui/dropzone.tsx
"use client";

import * as React from "react";
import { useDropzone, type DropzoneOptions } from "react-dropzone";
import { cn } from "@/lib/utils";
import { Upload, X, FileImage, FileVideo, File, Loader2 } from "lucide-react";
import Image from "next/image";

import { type FileError } from "react-dropzone";

// Exported for use in other components
export interface FileWithPreview extends File {
  preview?: string;
  errors: readonly FileError[];
}

interface DropzoneContextValue {
  files: FileWithPreview[];
  setFiles: React.Dispatch<React.SetStateAction<FileWithPreview[]>>;
  removeFile: (index: number) => void;
  isUploading: boolean;
  isDragActive: boolean;
  getRootProps: ReturnType<typeof useDropzone>["getRootProps"];
  getInputProps: ReturnType<typeof useDropzone>["getInputProps"];
  errors: { name: string; message: string }[];
  successes: string[];
}

const DropzoneContext = React.createContext<DropzoneContextValue | null>(null);

function useDropzoneContext(): DropzoneContextValue {
  const context = React.useContext(DropzoneContext);
  if (!context) {
    throw new Error("Dropzone components must be used within a Dropzone");
  }
  return context;
}

interface DropzoneProps extends Omit<DropzoneOptions, "onDrop"> {
  children: React.ReactNode;
  className?: string;
  files: FileWithPreview[];
  setFiles: React.Dispatch<React.SetStateAction<FileWithPreview[]>>;
  isUploading?: boolean;
  errors?: { name: string; message: string }[];
  successes?: string[];
}

export function Dropzone({
  children,
  className,
  files,
  setFiles,
  isUploading = false,
  errors = [],
  successes = [],
  ...dropzoneOptions
}: DropzoneProps): React.ReactElement {
  const onDrop = React.useCallback(
    (acceptedFiles: File[]) => {
      const newFiles = acceptedFiles.map((file) =>
        Object.assign(file, {
          // Create preview for both images AND videos
          preview:
            file.type.startsWith("image/") || file.type.startsWith("video/")
              ? URL.createObjectURL(file)
              : undefined,
          errors: [] as readonly FileError[],
        }),
      ) as FileWithPreview[];
      setFiles((prev) => [...prev, ...newFiles]);
    },
    [setFiles],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    ...dropzoneOptions,
  });

  const removeFile = React.useCallback(
    (index: number) => {
      setFiles((prev) => {
        const newFiles = [...prev];
        const removed = newFiles.splice(index, 1)[0];
        if (removed.preview !== undefined && removed.preview !== "") {
          URL.revokeObjectURL(removed.preview);
        }
        return newFiles;
      });
    },
    [setFiles],
  );

  // Cleanup previews on unmount
  React.useEffect(() => {
    return (): void => {
      files.forEach((file) => {
        if (file.preview !== undefined && file.preview !== "") {
          URL.revokeObjectURL(file.preview);
        }
      });
    };
  }, [files]);

  const contextValue: DropzoneContextValue = {
    files,
    setFiles,
    removeFile,
    isUploading,
    isDragActive,
    getRootProps,
    getInputProps,
    errors,
    successes,
  };

  return (
    <DropzoneContext.Provider value={contextValue}>
      <div
        {...getRootProps()}
        className={cn(
          "relative rounded-xl border border-dashed transition-all cursor-pointer",
          isDragActive
            ? "border-primary/60 bg-primary/5 scale-[1.01]"
            : "border-zinc-700/60 hover:border-zinc-600 bg-zinc-800/30 hover:bg-zinc-800/50",
          isUploading && "pointer-events-none opacity-50",
          className,
        )}
      >
        <input {...getInputProps()} />
        {children}
      </div>
    </DropzoneContext.Provider>
  );
}

export function DropzoneEmptyState(): React.ReactElement | null {
  const { isDragActive, files } = useDropzoneContext();

  if (files.length > 0) return null;

  return (
    <div
      className={cn(
        "flex items-center justify-center gap-3 py-3 px-4 transition-colors",
        isDragActive && "bg-zinc-800/50",
      )}
    >
      <div
        className={cn(
          "rounded-lg p-2 transition-colors",
          isDragActive ? "bg-primary/20" : "bg-zinc-800/50",
        )}
      >
        <Upload
          className={cn(
            "h-4 w-4 transition-colors",
            isDragActive ? "text-primary" : "text-zinc-500",
          )}
        />
      </div>
      <div className="text-left">
        <p
          className={cn(
            "text-sm font-medium transition-colors",
            isDragActive ? "text-primary" : "text-zinc-400",
          )}
        >
          {isDragActive ? "Drop to upload" : "Add photos or videos"}
        </p>
        <p className="text-xs text-zinc-600">PNG, JPG, MP4 • Max 25MB</p>
      </div>
    </div>
  );
}

export function DropzoneContent(): React.ReactElement | null {
  const { files, removeFile, isUploading, successes } = useDropzoneContext();

  if (files.length === 0) return null;

  return (
    <div className="p-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {files.map((file, index) => {
          const isImage = file.type.startsWith("image/");
          const isVideo = file.type.startsWith("video/");
          const isUploaded = successes.includes(file.name);

          return (
            <div
              key={`${file.name}-${index}`}
              className="relative group aspect-square rounded-lg overflow-hidden bg-zinc-800 border border-white/10"
            >
              {isImage && file.preview !== undefined && file.preview !== "" ? (
                <Image
                  src={file.preview}
                  alt={file.name}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="object-cover"
                />
              ) : isVideo &&
                file.preview !== undefined &&
                file.preview !== "" ? (
                <video
                  src={file.preview}
                  className="w-full h-full object-cover"
                  muted
                  playsInline
                  autoPlay
                  loop
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-2">
                  {isVideo ? (
                    <FileVideo className="h-8 w-8 text-zinc-500 mb-2" />
                  ) : (
                    <FileImage className="h-8 w-8 text-zinc-500 mb-2" />
                  )}
                  <p className="text-xs text-zinc-400 text-center truncate w-full">
                    {file.name}
                  </p>
                </div>
              )}

              {/* Upload Status Overlay */}
              {isUploading && !isUploaded && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <Loader2 className="h-6 w-6 text-white animate-spin" />
                </div>
              )}

              {/* Success Indicator */}
              {isUploaded && (
                <div className="absolute top-1 right-1 w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center">
                  <svg
                    className="w-3 h-3 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
              )}

              {/* Remove Button */}
              {!isUploading && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile(index);
                  }}
                  className="absolute top-1 right-1 p-1 bg-black/70 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
                >
                  <X className="h-3.5 w-3.5 text-white" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* File Count */}
      <p className="text-xs text-zinc-500 mt-3 text-center">
        {files.length} file{files.length !== 1 ? "s" : ""} selected
        {successes.length > 0 && ` • ${successes.length} uploaded`}
      </p>
    </div>
  );
}
