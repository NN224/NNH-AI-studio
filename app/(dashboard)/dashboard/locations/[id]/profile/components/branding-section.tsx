"use client";

import Image from "next/image";
import { ImageIcon, Camera, CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionWrapper } from "./section-wrapper";
import { MediaUploader } from "@/components/locations/media-uploader";
import type { ProfileData } from "../hooks/use-profile-data";

// ============================================================================
// Component
// ============================================================================

interface BrandingSectionProps {
  data: ProfileData;
  locationId: string;
}

export function BrandingSection({ data, locationId }: BrandingSectionProps) {
  const hasLogo = !!data.metadata?.logoUrl;
  const hasCover = !!data.metadata?.coverUrl;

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
      title="Branding & Photos"
      subtitle={`${completedFields}/2 images uploaded`}
      icon={ImageIcon}
      isComplete={isComplete}
      percentage={percentage}
      preview={
        <div className="flex -space-x-2">
          {data.metadata?.logoUrl && (
            <Image
              src={data.metadata.logoUrl}
              alt="Logo"
              width={24}
              height={24}
              className="w-6 h-6 rounded border-2 border-card object-cover"
            />
          )}
          {data.metadata?.coverUrl && (
            <Image
              src={data.metadata.coverUrl}
              alt="Cover"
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
            !hasLogo && "border border-dashed border-warning/30"
          )}
        >
          <div className="w-16 h-16 rounded-xl overflow-hidden border border-white/10 bg-muted flex items-center justify-center shrink-0">
            {data.metadata?.logoUrl ? (
              <Image
                src={data.metadata.logoUrl}
                alt="Logo"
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
                {hasLogo ? "Logo Uploaded" : "Logo Missing"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">Square, min 250×250px</p>
          </div>
          <MediaUploader
            locationId={locationId}
            category="LOGO"
            currentImageUrl={data.metadata?.logoUrl}
            title="Upload Logo"
            description="Upload your business logo"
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
            !hasCover && "border border-dashed border-warning/30"
          )}
        >
          <div className="w-24 h-16 rounded-lg overflow-hidden border border-white/10 bg-muted flex items-center justify-center shrink-0">
            {data.metadata?.coverUrl ? (
              <Image
                src={data.metadata.coverUrl}
                alt="Cover"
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
                {hasCover ? "Cover Set" : "Cover Missing"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">16:9, min 1080×608px</p>
          </div>
          <MediaUploader
            locationId={locationId}
            category="COVER"
            currentImageUrl={data.metadata?.coverUrl}
            title="Upload Cover"
            description="Upload a cover photo for your business"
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
