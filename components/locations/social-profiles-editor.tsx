// components/locations/social-profiles-editor.tsx
"use client";

import type React from "react";
import { useState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import {
  Facebook,
  Instagram,
  Linkedin,
  Twitter,
  Youtube,
  X,
  Check,
  ExternalLink,
  Loader2,
  Pencil,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getLocationAttributesAction } from "@/app/actions/attributes";
import { logError } from "@/lib/logger";

// Social platform configuration
const SOCIAL_PLATFORMS = [
  {
    id: "facebook",
    name: "Facebook",
    icon: Facebook,
    color: "bg-[#1877F2]",
    placeholder: "https://facebook.com/yourbusiness",
    pattern: /^https?:\/\/(www\.)?facebook\.com\/.+$/i,
    format: "https://www.facebook.com/{username}",
  },
  {
    id: "instagram",
    name: "Instagram",
    icon: Instagram,
    color: "bg-gradient-to-br from-[#833AB4] via-[#FD1D1D] to-[#F77737]",
    placeholder: "https://instagram.com/yourbusiness",
    pattern: /^https?:\/\/(www\.)?instagram\.com\/.+$/i,
    format: "https://www.instagram.com/{username}",
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    icon: Linkedin,
    color: "bg-[#0A66C2]",
    placeholder: "https://linkedin.com/company/yourbusiness",
    pattern: /^https?:\/\/(www\.)?linkedin\.com\/(company|in)\/.+$/i,
    format: "https://www.linkedin.com/company/{name}",
  },
  {
    id: "twitter",
    name: "X (Twitter)",
    icon: Twitter,
    color: "bg-black",
    placeholder: "https://x.com/yourbusiness",
    pattern: /^https?:\/\/(www\.)?(twitter|x)\.com\/.+$/i,
    format: "https://x.com/{username}",
  },
  {
    id: "youtube",
    name: "YouTube",
    icon: Youtube,
    color: "bg-[#FF0000]",
    placeholder: "https://youtube.com/@yourbusiness",
    pattern: /^https?:\/\/(www\.)?youtube\.com\/.+$/i,
    format: "https://www.youtube.com/@{channel}",
  },
  {
    id: "tiktok",
    name: "TikTok",
    icon: (): React.JSX.Element => (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
      </svg>
    ),
    color: "bg-black",
    placeholder: "https://tiktok.com/@yourbusiness",
    pattern: /^https?:\/\/(www\.)?tiktok\.com\/@.+$/i,
    format: "https://www.tiktok.com/@{username}",
  },
  {
    id: "pinterest",
    name: "Pinterest",
    icon: (): React.JSX.Element => (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M12 0a12 12 0 0 0-4.37 23.17c-.1-.94-.2-2.38.04-3.4l1.4-5.96s-.36-.72-.36-1.78c0-1.67.97-2.92 2.17-2.92 1.02 0 1.52.77 1.52 1.7 0 1.03-.66 2.58-1 4.01-.28 1.2.6 2.17 1.78 2.17 2.14 0 3.78-2.26 3.78-5.52 0-2.89-2.08-4.9-5.04-4.9-3.44 0-5.46 2.57-5.46 5.23 0 1.04.4 2.15.9 2.75a.36.36 0 0 1 .08.35l-.34 1.36c-.05.22-.18.27-.4.16-1.5-.7-2.43-2.88-2.43-4.64 0-3.78 2.75-7.26 7.92-7.26 4.16 0 7.4 2.97 7.4 6.93 0 4.14-2.6 7.46-6.22 7.46-1.21 0-2.36-.63-2.75-1.38l-.75 2.85c-.27 1.04-1 2.35-1.49 3.15A12 12 0 1 0 12 0z" />
      </svg>
    ),
    color: "bg-[#E60023]",
    placeholder: "https://pinterest.com/yourbusiness",
    pattern: /^https?:\/\/(www\.)?pinterest\.com\/.+$/i,
    format: "https://www.pinterest.com/{username}",
  },
  {
    id: "whatsapp",
    name: "WhatsApp",
    icon: (): React.JSX.Element => (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
      </svg>
    ),
    color: "bg-[#25D366]",
    placeholder: "https://wa.me/971XXXXXXXXX",
    pattern:
      /^https?:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\/.+$/i,
    format: "https://wa.me/{phone}",
  },
] as const;

// Mapping from platform ID to Google attribute ID
const PLATFORM_TO_ATTRIBUTE: Record<string, string> = {
  facebook: "url_facebook",
  instagram: "url_instagram",
  linkedin: "url_linkedin",
  twitter: "url_twitter",
  youtube: "url_youtube",
  tiktok: "url_tiktok",
  pinterest: "url_pinterest",
  whatsapp: "url_whatsapp",
};

export interface SocialProfiles {
  facebook?: string | null;
  instagram?: string | null;
  linkedin?: string | null;
  twitter?: string | null;
  youtube?: string | null;
  tiktok?: string | null;
  pinterest?: string | null;
  whatsapp?: string | null;
}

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
  const [editingPlatform, setEditingPlatform] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [attributeProfiles, setAttributeProfiles] = useState<SocialProfiles>(
    {},
  );
  const hasInitialSynced = useRef(false);

  // Stable reference to onChange to avoid re-triggering effects
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Effect 1: Fetch social URLs from Google attributes (depends only on locationId)
  useEffect(() => {
    if (locationId === null || locationId === undefined || locationId === "")
      return;
    let cancelled = false;

    const loadFromAttributes = async (): Promise<void> => {
      setIsLoading(true);
      try {
        const result = await getLocationAttributesAction({ locationId });
        if (cancelled) return;
        if (result.success && result.data?.attributes) {
          const socialUrls: SocialProfiles = {};

          for (const attr of result.data.attributes) {
            const nameParts = attr.name.split("/");
            const attrId = nameParts[nameParts.length - 1];

            for (const [platformId, googleAttrId] of Object.entries(
              PLATFORM_TO_ATTRIBUTE,
            )) {
              const uri = attr.uriValues?.[0]?.uri;
              if (
                attrId === googleAttrId &&
                uri !== null &&
                uri !== undefined &&
                uri !== ""
              ) {
                socialUrls[platformId as keyof SocialProfiles] = uri;
              }
            }
          }

          setAttributeProfiles(socialUrls);
          hasInitialSynced.current = false; // Allow sync for new data
        }
      } catch (err) {
        logError("Failed to load social profiles from attributes:", err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void loadFromAttributes();
    return (): void => {
      cancelled = true;
    };
  }, [locationId]);

  // Effect 2: Initial sync — push attribute profiles to parent if no value was provided
  useEffect(() => {
    if (hasInitialSynced.current) return;
    if (Object.keys(attributeProfiles).length === 0) return;
    if (
      value === null ||
      value === undefined ||
      Object.keys(value).length === 0
    ) {
      hasInitialSynced.current = true;
      onChangeRef.current(attributeProfiles);
    }
  }, [attributeProfiles, value]);

  // Merge provided value with attribute profiles
  const profiles = { ...attributeProfiles, ...value };

  // Get platforms that have values
  const activePlatforms = SOCIAL_PLATFORMS.filter((p) => {
    const v = profiles[p.id as keyof SocialProfiles];
    return v !== null && v !== undefined && v !== "";
  });

  // Get platforms that don't have values yet
  const availablePlatforms = SOCIAL_PLATFORMS.filter((p) => {
    const v = profiles[p.id as keyof SocialProfiles];
    return v === null || v === undefined || v === "";
  });

  const handleStartEdit = (platformId: string): void => {
    const raw = profiles[platformId as keyof SocialProfiles];
    const currentValue =
      raw !== null && raw !== undefined && raw !== "" ? raw : "";
    setInputValue(currentValue);
    setEditingPlatform(platformId);
    setError(null);
  };

  const handleSave = (platformId: string): void => {
    const platform = SOCIAL_PLATFORMS.find((p) => p.id === platformId);
    if (platform === undefined) return;

    // Validate URL
    if (
      inputValue !== "" &&
      inputValue !== null &&
      inputValue !== undefined &&
      !platform.pattern.test(inputValue)
    ) {
      setError(`Please enter a valid ${platform.name} URL`);
      return;
    }

    onChange({
      ...profiles,
      [platformId]:
        inputValue !== null && inputValue !== undefined && inputValue !== ""
          ? inputValue
          : null,
    });
    setEditingPlatform(null);
    setInputValue("");
    setError(null);
  };

  const handleRemove = (platformId: string): void => {
    const newProfiles = { ...profiles };
    delete newProfiles[platformId as keyof SocialProfiles];
    onChange(newProfiles);
  };

  const handleCancel = (): void => {
    setEditingPlatform(null);
    setInputValue("");
    setError(null);
  };

  return (
    <div className="space-y-4">
      {/* Loading State */}
      {isLoading === true ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span className="ms-2 text-sm text-zinc-400">{t("loading")}</span>
        </div>
      ) : null}

      {isLoading !== true ? (
        <>
          {/* Active Social Profiles */}
          <div className="space-y-2">
            <AnimatePresence mode="popLayout">
              {activePlatforms.map((platform) => {
                const Icon = platform.icon;
                const url = profiles[platform.id as keyof SocialProfiles];
                const isEditing = editingPlatform === platform.id;

                return (
                  <motion.div
                    key={platform.id}
                    layout
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="flex items-center gap-3 rounded-lg border border-white/[0.08] bg-zinc-800/30 p-3 min-w-0 overflow-hidden"
                  >
                    {/* Platform Icon */}
                    <div
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white",
                        platform.color,
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>

                    {isEditing ? (
                      /* Edit Mode */
                      <div className="flex flex-1 items-center gap-2 min-w-0">
                        <Input
                          value={inputValue}
                          onChange={(e) => {
                            setInputValue(e.target.value);
                            setError(null);
                          }}
                          placeholder={platform.placeholder}
                          className="h-9 flex-1 min-w-0 border-white/10 bg-zinc-900/50 text-sm"
                          disabled={disabled}
                          autoFocus
                        />
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => handleSave(platform.id)}
                          disabled={disabled}
                          className="h-9 w-9 text-emerald-500 hover:bg-emerald-500/10 hover:text-emerald-400"
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => void handleCancel()}
                          disabled={disabled}
                          className="h-9 w-9 text-zinc-400 hover:bg-zinc-700 hover:text-white"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      /* Display Mode */
                      <>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-zinc-300">
                            {platform.name}
                          </p>
                          <p className="truncate text-xs text-zinc-500">
                            {url}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          {url !== null && url !== undefined && url !== "" ? (
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              asChild
                              className="h-8 w-8 text-zinc-400 hover:text-white"
                            >
                              <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            </Button>
                          ) : null}
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => handleStartEdit(platform.id)}
                            disabled={disabled === true}
                            aria-label={t("edit")}
                            className="h-8 w-8 text-zinc-400 hover:text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              handleRemove(platform.id);
                            }}
                            disabled={disabled}
                            className="h-8 w-8 text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {/* Error Message */}
          {error !== null && error !== undefined && error !== "" && (
            <p className="text-sm text-red-400">{error}</p>
          )}

          {/* Add New Platform */}
          {availablePlatforms.length > 0 && (
            <div className="pt-2">
              <p className="mb-3 text-xs font-medium text-zinc-500">
                {t("add_profile")}
              </p>
              <div className="flex flex-wrap gap-2">
                {availablePlatforms.map((platform) => {
                  const Icon = platform.icon;
                  const isAdding = editingPlatform === platform.id;

                  if (isAdding) {
                    return (
                      <motion.div
                        key={platform.id}
                        initial={{ width: 40 }}
                        animate={{ width: "100%" }}
                        className="flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-800/50 p-2 min-w-0 overflow-hidden"
                      >
                        <div
                          className={cn(
                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white",
                            platform.color,
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                        <Input
                          value={inputValue}
                          onChange={(e) => {
                            setInputValue(e.target.value);
                            setError(null);
                          }}
                          placeholder={platform.placeholder}
                          className="h-8 flex-1 border-0 bg-transparent p-0 text-sm focus-visible:ring-0"
                          disabled={disabled}
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleSave(platform.id);
                            if (e.key === "Escape") handleCancel();
                          }}
                        />
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => handleSave(platform.id)}
                          disabled={disabled}
                          className="h-8 w-8 text-emerald-500 hover:bg-emerald-500/10"
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => void handleCancel()}
                          className="h-8 w-8 text-zinc-400 hover:bg-zinc-700"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </motion.div>
                    );
                  }

                  return (
                    <button
                      key={platform.id}
                      type="button"
                      onClick={() => handleStartEdit(platform.id)}
                      disabled={disabled}
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.08] bg-zinc-800/30 text-zinc-400 transition-all hover:border-white/20 hover:bg-zinc-800 hover:text-white disabled:opacity-50",
                      )}
                      title={`Add ${platform.name}`}
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Empty State */}
          {isLoading === false &&
          activePlatforms.length === 0 &&
          (editingPlatform === null || editingPlatform === undefined) ? (
            <div className="rounded-lg border border-dashed border-white/[0.08] bg-zinc-800/20 p-6 text-center">
              <p className="text-sm text-zinc-500">{t("no_profiles_empty")}</p>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
