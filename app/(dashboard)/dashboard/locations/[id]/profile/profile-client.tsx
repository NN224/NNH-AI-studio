"use client";

import { goToPublicPage } from "@/lib/i18n/navigate";
import Link from "next/link";
import { Loader2, AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/section-header";
import { useProfileData, type ProfileData } from "./hooks/use-profile-data";
import {
  BasicInfoSection,
  HoursSection,
  DescriptionSection,
  LocationSection,
  BrandingSection,
  SocialSection,
} from "./_components";

// ============================================================================
// Props
// ============================================================================

interface ProfileClientProps {
  locationId: string;
  initialData: ProfileData | null;
  canOptimizeDescription: boolean;
  isGoogleExpired: boolean;
}

// ============================================================================
// Main Component
// ============================================================================

export function ProfileClient({
  locationId,
  initialData,
  canOptimizeDescription,
  isGoogleExpired,
}: ProfileClientProps): React.JSX.Element {
  const t = useTranslations("profile");
  const tLayout = useTranslations("location_layout");
  const tHub = useTranslations("profile_hub");

  const { data, updateSection, isUpdating } = useProfileData(
    locationId,
    initialData,
  );

  if (data === null) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">
            {t("loading_profile")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <SectionHeader
          title={tLayout("tab_profile")}
          description={tHub("profile_desc")}
        />
      </div>

      {/* Shown once for the whole tab: attributes and photos are disabled by the same cause */}
      {isGoogleExpired && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 p-4 rounded-xl bg-warning-bg/10 border border-warning-border/20 text-warning text-sm"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle className="size-4 text-warning shrink-0" />
            <span dir="auto" className="truncate">
              {t("expired_banner.title")}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            asChild
            className="shrink-0 h-8 text-xs border-warning-border/30 text-warning hover:bg-warning-bg/20 hover:text-warning"
          >
            <Link href="/dashboard/settings?tab=connected">
              {t("expired_banner.reconnect")}
            </Link>
          </Button>
        </div>
      )}

      {/* Profile Sections Stack */}
      <div className="space-y-4">
        <div id="basic-info" className="scroll-mt-24 rounded-xl">
          <BasicInfoSection
            data={data}
            onUpdate={updateSection}
            isUpdating={isUpdating}
            disabled={isGoogleExpired}
          />
        </div>

        <div id="hours" className="scroll-mt-24 rounded-xl">
          <HoursSection
            data={data}
            onUpdate={updateSection}
            isUpdating={isUpdating}
            disabled={isGoogleExpired}
          />
        </div>

        <div id="description" className="scroll-mt-24 rounded-xl">
          <DescriptionSection
            data={data}
            locationId={locationId}
            onUpdate={updateSection}
            isUpdating={isUpdating}
            canOptimizeDescription={canOptimizeDescription}
            onUpgradeClick={() => goToPublicPage("/pricing")}
            disabled={isGoogleExpired}
          />
        </div>

        <div id="location" className="scroll-mt-24 rounded-xl">
          <LocationSection
            data={data}
            onUpdate={updateSection}
            isUpdating={isUpdating}
            disabled={isGoogleExpired}
          />
        </div>

        <div id="branding" className="scroll-mt-24 rounded-xl">
          <BrandingSection
            data={data}
            locationId={locationId}
            disabled={isGoogleExpired}
          />
        </div>

        <div id="social" className="scroll-mt-24 rounded-xl">
          <SocialSection
            data={data}
            locationId={locationId}
            onUpdate={updateSection}
            isUpdating={isUpdating}
            disabled={isGoogleExpired}
          />
        </div>
      </div>
    </div>
  );
}
