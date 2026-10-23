"use client";

import type React from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DESCRIPTION_MAX, UPLOAD_CATEGORIES } from "./upload-constants";
import type { QueueItem, UploadCategory } from "./upload-types";

interface UploadQueueItemProps {
  item: QueueItem;
  isProcessing: boolean;
  onUpdate: (
    id: string,
    patch: Partial<Pick<QueueItem, "category" | "description">>,
  ) => void;
  onRemove: (id: string) => void;
}

export function UploadQueueItem({
  item,
  isProcessing,
  onUpdate,
  onRemove,
}: UploadQueueItemProps): React.JSX.Element {
  const t = useTranslations("media_tab");
  const isEditable = !isProcessing && (item.status === "pending" || item.status === "error");

  return (
    <div
      className="flex items-start gap-3 p-2.5 rounded-lg bg-ui-2/70 border border-ui-3/80 text-xs"
    >
      {/* Thumbnail */}
      <div className="relative w-10 h-10 rounded bg-ui-3 shrink-0 overflow-hidden">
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
        <p className="font-medium text-ui-9 truncate">
          {item.file.name}
        </p>
        <p className="text-caption text-ui-6">
          {Math.round(item.file.size / 1024)} KB
        </p>
        {item.error && (
          <p className="text-caption text-red-400 truncate mt-0.5">
            {item.error}
          </p>
        )}
        <div className="mt-2 space-y-1.5">
          <Select
            value={item.category}
            onValueChange={(val) =>
              onUpdate(item.id, { category: val as UploadCategory })
            }
            disabled={!isEditable}
          >
            <SelectTrigger
              aria-label={t("photo_category")}
              className="h-8 w-full bg-ui-2 border-ui-3 text-sm sm:text-xs text-ui-9"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-ui-2 border-ui-3 text-ui-9">
              {UPLOAD_CATEGORIES.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>
                  {t(cat.labelKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="text"
            value={item.description}
            maxLength={DESCRIPTION_MAX}
            onChange={(e) => onUpdate(item.id, { description: e.target.value })}
            disabled={!isEditable}
            placeholder={t("photo_description_placeholder")}
            aria-label={t("photo_description")}
            className="h-8 w-full text-sm sm:text-xs"
          />
        </div>
      </div>

      {/* Status indicator */}
      <div className="shrink-0 flex items-center gap-2">
        {item.status === "pending" && (
          <span className="text-caption text-ui-7">
            {t("status_pending")}
          </span>
        )}
        {item.status === "resizing" && (
          <span className="text-caption text-amber-400 flex items-center gap-1.5">
            <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
            <span>{t("step_resizing")}</span>
          </span>
        )}
        {item.status === "uploading" && (
          <span className="text-caption text-primary flex items-center gap-1.5">
            <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
            <span>{t("step_uploading")}</span>
          </span>
        )}
        {item.status === "processing" && (
          <span className="text-caption text-amber-300 flex items-center gap-1.5 max-w-[220px] text-end leading-tight">
            <Clock className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>{t("step_processing")}</span>
          </span>
        )}
        {item.status === "success" && (
          <span className="text-caption text-emerald-400 flex items-center gap-1">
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
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => onRemove(item.id)}
            >
              <X className="size-3.5" />
            </Button>
          )}
      </div>
    </div>
  );
}
