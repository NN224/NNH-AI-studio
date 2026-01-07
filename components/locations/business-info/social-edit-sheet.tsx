"use client";

import { useState } from "react";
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
            Social Media Profiles
          </SheetTitle>
          <SheetDescription className="text-zinc-400">
            Connect your social accounts to your Google Business Profile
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
              💡 Why add social profiles?
            </h4>
            <ul className="text-sm text-zinc-500 space-y-1">
              <li>• Increases brand visibility on Google Search & Maps</li>
              <li>• Your latest social posts may appear on your listing</li>
              <li>• Builds trust with potential customers</li>
              <li>• Improves local SEO ranking</li>
            </ul>
          </div>

          {/* Supported Platforms Info */}
          <div className="flex items-start gap-3 rounded-lg bg-primary/5 border border-primary/10 p-4">
            <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="text-sm text-zinc-400">
              <p className="font-medium text-primary mb-1">
                Supported Platforms
              </p>
              <p>
                Google supports one link per platform: Facebook, Instagram,
                LinkedIn, X (Twitter), YouTube, TikTok, and Pinterest.
              </p>
            </div>
          </div>
        </div>

        <SheetFooter className="mt-8">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1 border-zinc-700 text-zinc-300 hover:bg-zinc-800"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={!hasChanges}
            isLoading={isSaving}
            loadingText="Saving..."
            className="flex-1 bg-primary text-white hover:bg-primary/90"
          >
            <Save className="h-4 w-4 mr-2" />
            Save Changes
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
