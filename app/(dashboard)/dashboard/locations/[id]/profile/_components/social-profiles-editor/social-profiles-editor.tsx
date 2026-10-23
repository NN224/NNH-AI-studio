"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { AnimatePresence } from "framer-motion";
import { useSocialProfiles } from "./use-social-profiles";
import { PlatformRow } from "./platform-row";
import { AddPlatformTile } from "./add-platform-tile";
import type { SocialProfiles } from "./types";

interface SocialProfilesEditorProps {
  value: SocialProfiles | null;
  onChange: (value: SocialProfiles) => void;
  disabled?: boolean;
  locationId?: string; // Optional: if provided, will load from Google attributes
}

export function SocialProfilesEditor({
  value,
  onChange,
  disabled,
  locationId,
}: SocialProfilesEditorProps): React.ReactElement {
  const t = useTranslations("socialProfiles");
  const {
    isLoading,
    editingPlatform,
    inputValue,
    error,
    profiles,
    activePlatforms,
    availablePlatforms,
    handleInputChange,
    handleStartEdit,
    handleSave,
    handleRemove,
    handleCancel,
  } = useSocialProfiles(value, onChange, locationId);

  return (
    <div className="space-y-4">
      {/* Loading State */}
      {isLoading === true ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span className="ms-2 text-sm text-ui-7">{t("loading")}</span>
        </div>
      ) : null}

      {isLoading !== true ? (
        <>
          {/* Active Social Profiles */}
          <div className="space-y-2">
            <AnimatePresence mode="popLayout">
              {activePlatforms.map((platform) => (
                <PlatformRow
                  key={platform.id}
                  platform={platform}
                  url={profiles[platform.id as keyof SocialProfiles]}
                  isEditing={editingPlatform === platform.id}
                  inputValue={inputValue}
                  disabled={disabled}
                  onInputChange={handleInputChange}
                  onSave={handleSave}
                  onCancel={handleCancel}
                  onStartEdit={handleStartEdit}
                  onRemove={handleRemove}
                />
              ))}
            </AnimatePresence>
          </div>

          {/* Error Message */}
          {error !== null && error !== undefined && error !== "" && (
            <p className="text-sm text-red-400">{error}</p>
          )}

          {/* Add New Platform */}
          {availablePlatforms.length > 0 && (
            <div className="pt-2">
              <p className="mb-3 text-xs font-medium text-ui-6">
                {t("add_profile")}
              </p>
              <div className="flex flex-wrap gap-2">
                {availablePlatforms.map((platform) => (
                  <AddPlatformTile
                    key={platform.id}
                    platform={platform}
                    isAdding={editingPlatform === platform.id}
                    inputValue={inputValue}
                    disabled={disabled}
                    onInputChange={handleInputChange}
                    onSave={handleSave}
                    onCancel={handleCancel}
                    onStartEdit={handleStartEdit}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {isLoading === false &&
          activePlatforms.length === 0 &&
          (editingPlatform === null || editingPlatform === undefined) ? (
            <div className="rounded-lg border border-dashed border-ui-12/[0.08] bg-ui-3/20 p-6 text-center">
              <p className="text-sm text-ui-6">{t("no_profiles_empty")}</p>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
