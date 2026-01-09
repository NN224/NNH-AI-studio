"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Share2, Loader2, Save, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  SocialProfilesEditor,
  type SocialProfiles,
} from "@/components/locations/social-profiles-editor";

interface SocialEditSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  socialProfiles: SocialProfiles | null;
  locationId: string;
  onSave: (profiles: SocialProfiles | null) => Promise<void>;
  isSaving?: boolean;
}

export function SocialEditSheet({
  open,
  onOpenChange,
  socialProfiles,
  locationId,
  onSave,
  isSaving = false,
}: SocialEditSheetProps) {
  const t = useTranslations("businessInfo");
  const [localProfiles, setLocalProfiles] = useState<SocialProfiles | null>(
    socialProfiles,
  );

  // Reset state when sheet opens
  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setLocalProfiles(socialProfiles);
    }
    onOpenChange(newOpen);
  };

  const handleSave = async () => {
    await onSave(localProfiles);
    onOpenChange(false);
  };

  // Check if profiles have changed
  const hasChanges =
    JSON.stringify(localProfiles) !== JSON.stringify(socialProfiles);

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent className="bg-zinc-900 border-zinc-800 w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-white flex items-center gap-2">
            <Share2 className="h-5 w-5 text-zinc-400" />
            {t("social_title")}
          </SheetTitle>
          <SheetDescription className="text-zinc-400">
            {t("social_subtitle")}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          {/* Social Profiles Editor */}
          <SocialProfilesEditor
            value={localProfiles}
            onChange={setLocalProfiles}
            locationId={locationId}
          />

          {/* Tips */}
          <div className="rounded-lg bg-zinc-800/30 p-4">
            <h4 className="text-sm font-medium text-zinc-300 mb-2">
              {t("social_tips_title")}
            </h4>
            <ul className="text-sm text-zinc-500 space-y-1">
              <li>• {t("social_tip_visibility")}</li>
              <li>• {t("social_tip_posts")}</li>
              <li>• {t("social_tip_trust")}</li>
              <li>• {t("social_tip_seo")}</li>
            </ul>
          </div>

          {/* Supported Platforms Info */}
          <div className="flex items-start gap-3 rounded-lg bg-primary/5 border border-primary/10 p-4">
            <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="text-sm text-zinc-400">
              <p className="font-medium text-primary mb-1">
                {t("social_supported_platforms")}
              </p>
              <p>{t("social_platforms_list")}</p>
            </div>
          </div>
        </div>

        <SheetFooter className="mt-8">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1 border-zinc-700 text-zinc-300 hover:bg-zinc-800"
          >
            {t("cancel")}
          </Button>
          <Button
            onClick={handleSave}
            disabled={!hasChanges}
            isLoading={isSaving}
            loadingText={t("saving")}
            className="flex-1 bg-primary text-white hover:bg-primary/90"
          >
            <Save className="h-4 w-4 mr-2" />
            {t("save_changes")}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
