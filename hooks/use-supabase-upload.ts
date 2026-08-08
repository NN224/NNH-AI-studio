import { createClient } from "@/lib/supabase/client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { type FileRejection, useDropzone } from "react-dropzone";
import { type FileWithPreview } from "@/components/ui/dropzone";
import { logError, logInfo, logWarn } from "@/lib/logger";
import { STORAGE_CACHE_CONTROL_SECONDS } from "@/lib/constants";

const supabase = createClient();

interface UseSupabaseUploadOptions {
  /**
   * Name of bucket to upload files to in your Supabase project
   */
  bucketName: string;
  /**
   * Folder to upload files to in the specified bucket within your Supabase project.
   *
   * Defaults to uploading files to the root of the bucket
   *
   * e.g If specified path is `test`, your file will be uploaded as `test/file_name`
   */
  path?: string;
  /**
   * Allowed MIME types for each file upload (e.g `image/png`, `text/html`, etc). Wildcards are also supported (e.g `image/*`).
   *
   * Defaults to allowing uploading of all MIME types.
   */
  allowedMimeTypes?: string[];
  /**
   * Maximum upload size of each file allowed in bytes. (e.g 1000 bytes = 1 KB)
   */
  maxFileSize?: number;
  /**
   * Maximum number of files allowed per upload.
   */
  maxFiles?: number;
  /**
   * The number of seconds the asset is cached in the browser and in the Supabase CDN.
   *
   * This is set in the Cache-Control: max-age=<seconds> header. Defaults to
   * STORAGE_CACHE_CONTROL_SECONDS — every re-fetch is Supabase egress.
   */
  cacheControl?: number;
  /**
   * When set to true, the file is overwritten if it exists.
   *
   * When set to false, an error is thrown if the object already exists. Defaults to `false`
   */
  upsert?: boolean;
}

const useSupabaseUpload = (
  options: UseSupabaseUploadOptions,
): ReturnType<typeof useDropzone> & {
  files: FileWithPreview[];
  setFiles: React.Dispatch<React.SetStateAction<FileWithPreview[]>>;
  successes: string[];
  isSuccess: boolean;
  loading: boolean;
  errors: { name: string; message: string }[];
  setErrors: React.Dispatch<
    React.SetStateAction<{ name: string; message: string }[]>
  >;
  onUpload: () => Promise<string[]>;
  maxFileSize: number;
  maxFiles: number;
  allowedMimeTypes: string[];
} => {
  const {
    bucketName,
    path,
    allowedMimeTypes = [],
    maxFileSize = Number.POSITIVE_INFINITY,
    maxFiles = 1,
    cacheControl = Number(STORAGE_CACHE_CONTROL_SECONDS),
    upsert = false,
  } = options;

  const [files, setFiles] = useState<FileWithPreview[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [errors, setErrors] = useState<{ name: string; message: string }[]>([]);
  const [successes, setSuccesses] = useState<string[]>([]);

  const isSuccess = useMemo(() => {
    if (errors.length === 0 && successes.length === 0) {
      return false;
    }
    if (errors.length === 0 && successes.length === files.length) {
      return true;
    }
    return false;
  }, [errors.length, successes.length, files.length]);

  const onDrop = useCallback(
    (acceptedFiles: File[], fileRejections: FileRejection[]) => {
      const validFiles = acceptedFiles
        .filter((file) => !files.find((x) => x.name === file.name))
        .map((file) => {
          (file as FileWithPreview).preview = URL.createObjectURL(file);
          (file as FileWithPreview).errors = [];
          return file as FileWithPreview;
        });

      const invalidFiles = fileRejections.map(({ file, errors }) => {
        (file as FileWithPreview).preview = URL.createObjectURL(file);
        (file as FileWithPreview).errors = errors;
        return file as FileWithPreview;
      });

      const newFiles = [...files, ...validFiles, ...invalidFiles];

      setFiles(newFiles);
    },
    [files, setFiles],
  );

  const dropzoneProps = useDropzone({
    onDrop,
    noClick: true,
    accept: allowedMimeTypes.reduce(
      (acc, type) => ({ ...acc, [type]: [] }),
      {},
    ),
    maxSize: maxFileSize,
    maxFiles: maxFiles,
    multiple: maxFiles !== 1,
  });

  const onUpload = useCallback(async () => {
    setLoading(true);

    // [Joshen] This is to support handling partial successes
    // If any files didn't upload for any reason, hitting "Upload" again will only upload the files that had errors
    const filesWithErrors = errors.map((x) => x.name);
    const filesToUpload =
      filesWithErrors.length > 0
        ? [
            ...files.filter((f) => filesWithErrors.includes(f.name)),
            ...files.filter((f) => !successes.includes(f.name)),
          ]
        : files;

    const responses = await Promise.all(
      filesToUpload.map(async (file) => {
        // Sanitize filename: remove special chars, add timestamp for uniqueness
        const ext = file.name.split(".").pop() ?? "";
        const baseName = file.name
          .replace(/\.[^/.]+$/, "") // Remove extension
          .replace(/[^a-zA-Z0-9-_]/g, "_") // Replace special chars with underscore
          .substring(0, 50); // Limit length
        const timestamp = Date.now();
        const sanitizedName = `${baseName}_${timestamp}.${ext}`;

        const pathStr = (path ?? "").trim();
        const uploadPath =
          pathStr !== "" ? `${pathStr}/${sanitizedName}` : sanitizedName;
        logWarn("[Upload] Starting upload", {
          bucket: bucketName,
          path: uploadPath,
          fileSize: file.size,
          fileType: file.type,
          upsert,
        });

        const { error } = await supabase.storage
          .from(bucketName)
          .upload(uploadPath, file, {
            cacheControl: cacheControl.toString(),
            upsert,
          });

        if (error) {
          logError("[Upload] Failed:", {
            path: uploadPath,
            error: error.message,
            statusCode: (error as { statusCode?: number }).statusCode,
            details: error,
          });
          return {
            name: file.name,
            message: error.message,
            uploadedName: null,
          };
        } else {
          logInfo("[Upload] Success", { uploadPath });
          return {
            name: file.name,
            message: undefined,
            uploadedName: sanitizedName,
          };
        }
      }),
    );

    const responseErrors = responses.filter((x) => x.message !== undefined);
    // if there were errors previously, this function tried to upload the files again so we should clear/overwrite the existing errors.
    setErrors(responseErrors);

    const responseSuccesses = responses.filter((x) => x.message === undefined);
    const newSuccesses = Array.from(
      new Set([...successes, ...responseSuccesses.map((x) => x.name)]),
    );
    setSuccesses(newSuccesses);

    setLoading(false);

    // Return uploaded file names (sanitized) so callers can use them immediately
    // (State updates are async, so successes won't be available until next render)
    const uploadedNames = responseSuccesses
      .map((x) => x.uploadedName)
      .filter((name): name is string => name !== null);
    return uploadedNames;
  }, [files, path, bucketName, errors, successes, cacheControl, upsert]);

  useEffect(() => {
    if (files.length === 0) {
      setErrors([]);
      return;
    }

    // If the number of files doesn't exceed the maxFiles parameter, remove the error 'Too many files' from each file
    if (files.length <= maxFiles) {
      setFiles((prevFiles) => {
        let changed = false;
        const newFiles = prevFiles.map((file) => {
          if (file.errors.some((e) => e.code === "too-many-files")) {
            changed = true;
            return {
              ...file,
              errors: file.errors.filter((e) => e.code !== "too-many-files"),
            };
          }
          return file;
        });
        // Only return new array if something changed, otherwise React won't re-render
        return changed ? newFiles : prevFiles;
      });
    }
  }, [files.length, maxFiles]);

  return {
    files,
    setFiles,
    successes,
    isSuccess,
    loading,
    errors,
    setErrors,
    onUpload,
    maxFileSize: maxFileSize,
    maxFiles: maxFiles,
    allowedMimeTypes,
    ...dropzoneProps,
  };
};

export { useSupabaseUpload, type UseSupabaseUploadOptions };
