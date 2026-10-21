"use client";

import { goToPublicPage } from "@/lib/i18n/navigate";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Loader2,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useProfileData, type ProfileData } from "./hooks/use-profile-data";
import {
  BasicInfoSection,
  HoursSection,
  DescriptionSection,
  LocationSection,
  BrandingSection,
  SocialSection,
} from "./components";

// ============================================================================
// Props
// ============================================================================

interface ProfileClientProps {
  locationId: string;
  initialData: ProfileData | null;
  canOptimizeDescription: boolean;
  isGoogleExpired: boolean;
  auditIssueCount: number;
}

// ============================================================================
// Main Component
// ============================================================================

export function ProfileClient({
  locationId,
  initialData,
  canOptimizeDescription,
  isGoogleExpired,
  auditIssueCount,
}: ProfileClientProps): React.JSX.Element {
  const t = useTranslations("profile");
  const router = useRouter();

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
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Expired Google banner or Slim audit line */}
      {isGoogleExpired ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200 text-sm"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle className="size-4 text-amber-400 shrink-0" />
            <span dir="auto" className="truncate">
              {t("expired_banner.title")}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            asChild
            className="shrink-0 h-8 text-xs border-amber-500/30 text-amber-300 hover:bg-amber-500/20 hover:text-amber-100"
          >
            <Link href="/dashboard/settings?tab=connected">
              {t("expired_banner.reconnect")}
            </Link>
          </Button>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm py-1 px-1">
          <div className="flex items-center gap-2">
            {auditIssueCount > 0 ? (
              <Link
                href={`/dashboard/locations/${locationId}/audit`}
                className="font-medium text-primary hover:underline flex items-center gap-1.5"
              >
                <span>
                  {t("audit_line.issues", { count: auditIssueCount })}
                </span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </Link>
            ) : (
              <span className="flex items-center gap-1.5 text-success font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {t("audit_line.all_set")}
              </span>
            )}
          </div>
          <p className="text-muted-foreground text-xs">
            {t("audit_line.live_note")}
          </p>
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
