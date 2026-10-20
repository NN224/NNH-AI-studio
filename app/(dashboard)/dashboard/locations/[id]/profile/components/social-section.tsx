"use client";

import { useState, useEffect } from "react";
import {
  Link2,
  Facebook,
  Instagram,
  Linkedin,
  Twitter,
  Youtube,
  Pin as PinIcon,
  Music2,
  MessageCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionWrapper } from "./section-wrapper";
import {
  SocialProfilesEditor,
  type SocialProfiles,
} from "@/components/locations/social-profiles-editor";
import type { ProfileData } from "../hooks/use-profile-data";
import { sanitizeUrl } from "@/lib/utils";
import { useTranslations } from "next-intl";

// ============================================================================
// Platform Config (for view mode display)
// ============================================================================

const socialPlatforms = [
  { key: "facebook", name: "Facebook", Icon: Facebook, color: "bg-[#1877F2]" },
  {
    key: "instagram",
    name: "Instagram",
    Icon: Instagram,
    color: "bg-gradient-to-br from-[#833AB4] via-[#FD1D1D] to-[#F77737]",
  },
  {
    key: "twitter",
    name: "X",
    Icon: Twitter,
    color: "bg-black border border-white/20",
  },
  { key: "youtube", name: "YouTube", Icon: Youtube, color: "bg-[#FF0000]" },
  { key: "linkedin", name: "LinkedIn", Icon: Linkedin, color: "bg-[#0A66C2]" },
  { key: "pinterest", name: "Pinterest", Icon: PinIcon, color: "bg-[#E60023]" },
  {
    key: "tiktok",
    name: "TikTok",
    Icon: Music2,
    color: "bg-black border border-white/20",
  },
  {
    key: "whatsapp",
    name: "WhatsApp",
    Icon: MessageCircle,
    color: "bg-[#25D366]",
  },
] as const;

// ============================================================================
// Component
// ============================================================================

interface SocialSectionProps {
  data: ProfileData;
  locationId: string;
  onUpdate: (updates: Partial<ProfileData>) => Promise<boolean>;
  isUpdating: boolean;
  disabled?: boolean;
}

export function SocialSection({
  data,
  locationId,
  onUpdate,
  isUpdating,
  disabled,
}: SocialSectionProps): React.JSX.Element {
  const t = useTranslations("profile");
  const [isEditing, setIsEditing] = useState(false);
  const [localProfiles, setLocalProfiles] = useState<SocialProfiles>(
    data.socialProfiles ?? {},
  );

  // Reset local state when data changes
  useEffect((): void => {
    setLocalProfiles(data.socialProfiles ?? {});
  }, [data.socialProfiles]);

  const socialProfiles = data.socialProfiles ?? {};
  const connectedCount = Object.values(socialProfiles).filter(
    (value) => value !== null && value !== undefined && value !== "",
  ).length;
  const totalPlatforms = socialPlatforms.length;

  // Calculate completion
  const isComplete = connectedCount >= 3; // At least 3 social profiles
  const percentage = Math.round((connectedCount / totalPlatforms) * 100);

  // Handle save
  const handleSave = async (): Promise<void> => {
    const success = await onUpdate({ socialProfiles: localProfiles });
    if (success) {
      setIsEditing(false);
    }
  };

  // Handle cancel
  const handleCancel = (): void => {
    setLocalProfiles(data.socialProfiles ?? {});
    setIsEditing(false);
  };

  return (
    <SectionWrapper
      title={t("social_profiles")}
      subtitle={t("profiles_connected", {
        connected: connectedCount,
        total: totalPlatforms,
      })}
      icon={Link2}
      isComplete={isComplete}
      percentage={percentage}
      isEditing={isEditing}
      disabled={disabled}
      onEdit={() => setIsEditing(true)}
      onCancel={handleCancel}
      onSave={handleSave}
      isSaving={isUpdating}
      preview={
        <div className="flex -space-x-1 rtl:space-x-reverse">
          {socialPlatforms.slice(0, 4).map(({ key, Icon, color }) => {
            const profileUrl =
              (socialProfiles as Record<string, string | null | undefined>)[
                key
              ] ?? "";
            const hasProfile = profileUrl !== "";
            if (!hasProfile) return null;
            return (
              <div
                key={key}
                className={cn(
                  "w-5 h-5 rounded flex items-center justify-center",
                  color,
                )}
              >
                <Icon className="w-3 h-3 text-white" />
              </div>
            );
          })}
          {connectedCount > 4 && (
            <div className="w-5 h-5 bg-muted rounded flex items-center justify-center text-muted-foreground text-[10px] font-medium">
              +{connectedCount - 4}
            </div>
          )}
        </div>
      }
      editContent={
        <div className="space-y-4">
          {/* Social Profiles Editor - Inline */}
          <SocialProfilesEditor
            value={localProfiles}
            onChange={setLocalProfiles}
            locationId={locationId}
          />

          {/* Tips */}
          <div className="rounded-lg bg-zinc-800/30 p-3">
            <h4 className="text-xs font-medium text-zinc-300 mb-1.5">
              {t("why_add_social_profiles")}
            </h4>
            <ul className="text-[10px] text-zinc-500 space-y-0.5">
              <li>{t("social_tip_1")}</li>
              <li>{t("social_tip_2")}</li>
              <li>{t("social_tip_3")}</li>
            </ul>
          </div>
        </div>
      }
    >
      {/* View Mode Content */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {socialPlatforms.map(({ key, name, Icon, color }) => {
          const url = (
            socialProfiles as Record<string, string | null | undefined>
          )?.[key];
          const safeUrl = sanitizeUrl(url) ?? "";
          const hasProfile = safeUrl !== "";
          const isHttpUrl = /^https?:\/\//i.test(safeUrl);
          const isClickable = hasProfile && isHttpUrl;

          const content = (
            <>
              <div
                className={cn(
                  "w-7 h-7 rounded flex items-center justify-center shrink-0",
                  color,
                  !hasProfile && "opacity-40",
                )}
              >
                <Icon className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <p
                  className={cn(
                    "text-[10px] font-medium truncate",
                    hasProfile ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {name}
                </p>
                <p
                  className={cn(
                    "text-[9px]",
                    hasProfile ? "text-success" : "text-muted-foreground",
                  )}
                >
                  {hasProfile ? t("connected") : t("not_set")}
                </p>
              </div>
            </>
          );

          const cardClassName = cn(
            "p-2 rounded-lg flex items-center gap-2 transition-colors",
            hasProfile
              ? "bg-muted/30"
              : "bg-muted/10 border border-dashed border-muted-foreground/20",
            isClickable && "hover:bg-muted/50 cursor-pointer",
          );

          if (isClickable) {
            return (
              <a
                key={key}
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cardClassName}
              >
                {content}
              </a>
            );
          }

          return (
            <div key={key} className={cardClassName}>
              {content}
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}
