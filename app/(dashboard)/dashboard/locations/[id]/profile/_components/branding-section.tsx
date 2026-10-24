"use client";

import Image from "next/image";
import { ImageIcon, Camera, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SectionWrapper } from "./section-wrapper";
import { MediaUploader } from "@/components/locations/media-uploader";
import type { ProfileData } from "../hooks/use-profile-data";
import { useTranslations } from "next-intl";

// ============================================================================
// Component
// ============================================================================

interface BrandingSectionProps {
  data: ProfileData;
  locationId: string;
  disabled?: boolean;
}

// shortcut: Radix asChild triggers overwrite Button's data-slot (the glass radius
// hangs on it); drop the explicit data-slot once Button spreads props first.
interface ImageTileProps {
  hasImage: boolean;
  preview: React.ReactNode;
  previewClassName: string;
  statusText: string;
  requirements: string;
  uploader: React.ReactNode;
}

function ImageTile({
  hasImage,
  preview,
  previewClassName,
  statusText,
  requirements,
  uploader,
}: ImageTileProps): React.JSX.Element {
  return (
    <Card size="compact" className="flex-row items-center gap-4">
      <div
        className={`${previewClassName} rounded-lg overflow-hidden bg-muted flex items-center justify-center shrink-0`}
      >
        {preview}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          {hasImage ? (
            <CheckCircle2 className="h-4 w-4 text-success" />
          ) : (
            <AlertCircle className="h-4 w-4 text-warning" />
          )}
          <span className="text-sm font-medium text-foreground">
            {statusText}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">{requirements}</p>
      </div>
      {uploader}
    </Card>
  );
}

export function BrandingSection({
  data,
  locationId,
  disabled,
}: BrandingSectionProps): React.JSX.Element {
  const t = useTranslations("profile");
  const logoUrl = data.metadata?.logoUrl ?? "";
  const coverUrl = data.metadata?.coverUrl ?? "";
  const hasLogo = logoUrl !== "";
  const hasCover = coverUrl !== "";

  // Calculate completion
  const completedFields = [hasLogo, hasCover].filter(Boolean).length;
  const isComplete = hasLogo && hasCover;
  const percentage = Math.round((completedFields / 2) * 100);

  const initials = data.locationName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <SectionWrapper
      title={t("branding_photos")}
      subtitle={t("images_uploaded", { completed: completedFields, total: 2 })}
      icon={ImageIcon}
      isComplete={isComplete}
      percentage={percentage}
      disabled={disabled}
      preview={
        <div className="flex -space-x-2 rtl:space-x-reverse">
          {hasLogo && (
            <Image
              src={logoUrl}
              alt={t("logo")}
              width={24}
              height={24}
              className="w-6 h-6 rounded border-2 border-card object-cover"
            />
          )}
          {hasCover && (
            <Image
              src={coverUrl}
              alt={t("cover")}
              width={24}
              height={24}
              className="w-6 h-6 rounded border-2 border-card object-cover"
            />
          )}
        </div>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <ImageTile
          hasImage={hasLogo}
          previewClassName="w-16 h-16"
          preview={
            hasLogo ? (
              <Image
                src={logoUrl}
                alt={t("logo")}
                width={64}
                height={64}
                className="object-cover w-full h-full"
              />
            ) : (
              <span className="text-xl font-bold text-foreground">
                {initials}
              </span>
            )
          }
          statusText={hasLogo ? t("logo_uploaded") : t("logo_missing")}
          requirements={t("logo_requirements")}
          uploader={
            <MediaUploader
              locationId={locationId}
              category="LOGO"
              currentImageUrl={hasLogo ? logoUrl : null}
              title={t("upload_logo")}
              description={t("upload_logo_description")}
              aspectRatio="square"
              minWidth={250}
              minHeight={250}
              trigger={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  data-slot="button"
                  aria-label={t("upload_logo")}
                >
                  <Camera className="size-4" />
                </Button>
              }
            />
          }
        />

        <ImageTile
          hasImage={hasCover}
          previewClassName="w-24 h-16"
          preview={
            hasCover ? (
              <Image
                src={coverUrl}
                alt={t("cover")}
                width={96}
                height={64}
                className="object-cover w-full h-full"
              />
            ) : (
              <ImageIcon className="h-6 w-6 text-muted-foreground" />
            )
          }
          statusText={hasCover ? t("cover_set") : t("cover_missing")}
          requirements={t("cover_requirements")}
          uploader={
            <MediaUploader
              locationId={locationId}
              category="COVER"
              currentImageUrl={hasCover ? coverUrl : null}
              title={t("upload_cover")}
              description={t("upload_cover_description")}
              aspectRatio="video"
              minWidth={1080}
              minHeight={608}
              trigger={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  data-slot="button"
                  aria-label={t("upload_cover")}
                >
                  <Camera className="size-4" />
                </Button>
              }
            />
          }
        />
      </div>
    </SectionWrapper>
  );
}
