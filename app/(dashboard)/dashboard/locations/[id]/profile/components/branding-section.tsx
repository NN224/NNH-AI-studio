"use client";

import Image from "next/image";
import { ImageIcon, Camera, CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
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
}

export function BrandingSection({ data, locationId }: BrandingSectionProps) {
  const t = useTranslations("profile");
  const hasLogo = Boolean(data.metadata?.logoUrl);
  const hasCover = Boolean(data.metadata?.coverUrl);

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
      preview={
        <div className="flex -space-x-2">
          {data.metadata?.logoUrl && (
            <Image
              src={data.metadata.logoUrl}
              alt={t("logo")}
              width={24}
              height={24}
              className="w-6 h-6 rounded border-2 border-card object-cover"
            />
          )}
          {data.metadata?.coverUrl && (
            <Image
              src={data.metadata.coverUrl}
              alt={t("cover")}
              width={24}
              height={24}
              className="w-6 h-6 rounded border-2 border-card object-cover"
            />
          )}
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-4">
        {/* Logo Card */}
        <div
          className={cn(
            "bg-muted/30 rounded-xl p-4 flex items-center gap-4 group hover:bg-muted/50 transition-colors",
            !hasLogo && "border border-dashed border-warning/30",
          )}
        >
          <div className="w-16 h-16 rounded-xl overflow-hidden border border-white/10 bg-muted flex items-center justify-center shrink-0">
            {data.metadata?.logoUrl ? (
              <Image
                src={data.metadata.logoUrl}
                alt={t("logo")}
                width={64}
                height={64}
                className="object-cover w-full h-full"
              />
            ) : (
              <span className="text-xl font-bold text-primary">{initials}</span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              {hasLogo ? (
                <CheckCircle2 className="h-4 w-4 text-success" />
              ) : (
                <AlertCircle className="h-4 w-4 text-warning" />
              )}
              <span className="text-sm font-medium text-foreground">
                {hasLogo ? t("logo_uploaded") : t("logo_missing")}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {t("logo_requirements")}
            </p>
          </div>
          <MediaUploader
            locationId={locationId}
            category="LOGO"
            currentImageUrl={data.metadata?.logoUrl}
            title={t("upload_logo")}
            description={t("upload_logo_description")}
            aspectRatio="square"
            minWidth={250}
            minHeight={250}
            trigger={
              <button className="p-2 rounded-lg bg-white/5 text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors">
                <Camera className="h-4 w-4" />
              </button>
            }
          />
        </div>

        {/* Cover Card */}
        <div
          className={cn(
            "bg-muted/30 rounded-xl p-4 flex items-center gap-4 group hover:bg-muted/50 transition-colors",
            !hasCover && "border border-dashed border-warning/30",
          )}
        >
          <div className="w-24 h-16 rounded-lg overflow-hidden border border-white/10 bg-muted flex items-center justify-center shrink-0">
            {data.metadata?.coverUrl ? (
              <Image
                src={data.metadata.coverUrl}
                alt={t("cover")}
                width={96}
                height={64}
                className="object-cover w-full h-full"
              />
            ) : (
              <ImageIcon className="h-6 w-6 text-muted-foreground" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              {hasCover ? (
                <CheckCircle2 className="h-4 w-4 text-success" />
              ) : (
                <AlertCircle className="h-4 w-4 text-warning" />
              )}
              <span className="text-sm font-medium text-foreground">
                {hasCover ? t("cover_set") : t("cover_missing")}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {t("cover_requirements")}
            </p>
          </div>
          <MediaUploader
            locationId={locationId}
            category="COVER"
            currentImageUrl={data.metadata?.coverUrl}
            title={t("upload_cover")}
            description={t("upload_cover_description")}
            aspectRatio="video"
            minWidth={1080}
            minHeight={608}
            trigger={
              <button className="p-2 rounded-lg bg-white/5 text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors">
                <Camera className="h-4 w-4" />
              </button>
            }
          />
        </div>
      </div>
    </SectionWrapper>
  );
}
