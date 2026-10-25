"use client";

import type React from "react";
import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Image as ImageIcon, Link as LinkIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PostImageChoice } from "@/app/data/posts";
import { isProxiedImageHost } from "@/lib/images/proxied-image-host";

interface ImagePickerProps {
  imageChoices: PostImageChoice[];
  selectedImageUrl: string | null;
  onSelectImage: (val: string | null) => void;
}

export function ImagePicker({
  imageChoices,
  selectedImageUrl,
  onSelectImage,
}: ImagePickerProps): React.JSX.Element {
  const t = useTranslations("posts_tab");
  const [imageTab, setImageTab] = useState<"library" | "url">("library");
  const [customImageUrl, setCustomImageUrl] = useState("");
  const [isChanging, setIsChanging] = useState(false);

  const handleSelect = (url: string | null): void => {
    onSelectImage(url);
    setIsChanging(false);
  };

  const handleCustomUrlApply = (): void => {
    const trimmed = customImageUrl.trim();
    if (trimmed.length > 0) {
      handleSelect(trimmed);
      setCustomImageUrl("");
    }
  };

  return (
    <Card size="compact" className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium flex items-center gap-1.5">
          <ImageIcon className="h-4 w-4 text-muted-foreground" />
          {t("image_section_title")}
        </Label>
        {selectedImageUrl && (
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={isChanging}
              onClick={() => setIsChanging((v) => !v)}
              className="h-7 px-2 text-xs"
            >
              {t("change_image")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleSelect(null)}
              className="h-7 px-2 text-xs"
            >
              <X className="me-1 h-3.5 w-3.5" />
              {t("remove_image")}
            </Button>
          </div>
        )}
      </div>

      {selectedImageUrl && (
        <div className="relative aspect-video max-w-xs overflow-hidden rounded-lg border border-border/60 bg-background/50">
          <Image
            unoptimized={!isProxiedImageHost(selectedImageUrl)}
            src={selectedImageUrl}
            alt={t("image_preview")}
            fill
            sizes="(max-width: 640px) 100vw, 320px"
            className="object-cover"
          />
        </div>
      )}

      {(!selectedImageUrl || isChanging) && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={imageTab === "library"}
              onClick={() => setImageTab("library")}
              className="h-7 text-xs"
            >
              <ImageIcon className="me-1.5 h-3.5 w-3.5" />
              {t("image_from_library")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={imageTab === "url"}
              onClick={() => setImageTab("url")}
              className="h-7 text-xs"
            >
              <LinkIcon className="me-1.5 h-3.5 w-3.5" />
              {t("image_from_url")}
            </Button>
          </div>

          {imageTab === "library" ? (
            imageChoices.length > 0 ? (
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 max-h-36 overflow-y-auto rounded-lg border border-border/40 p-1.5">
                {imageChoices.map((choice) => (
                  <Button
                    key={choice.id}
                    type="button"
                    variant="ghost"
                    size="auto"
                    onClick={() => handleSelect(choice.googleUrl)}
                    className="group relative aspect-square overflow-hidden hover:opacity-90"
                  >
                    <Image
                      src={choice.googleUrl}
                      alt={choice.description ?? t("image_alt")}
                      fill
                      sizes="64px"
                      className="object-cover transition group-hover:scale-105"
                    />
                  </Button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground py-2">
                {t("no_library_photos")}
              </p>
            )
          ) : (
            <div className="flex gap-2">
              <Input
                type="url"
                placeholder={t("image_url_placeholder")}
                value={customImageUrl}
                onChange={(e) => setCustomImageUrl(e.target.value)}
                className="h-8 text-xs"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleCustomUrlApply}
                disabled={customImageUrl.trim().length === 0}
                className="h-8 text-xs shrink-0"
              >
                {t("apply_url")}
              </Button>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
