"use client";

import { useEffect, useRef, useState } from "react";
import { getLocationAttributesAction } from "@/app/actions/attributes";
import { logError } from "@/lib/logger";
import { SOCIAL_ATTRIBUTE_IDS } from "@/lib/google/social-attributes";
import { SOCIAL_PLATFORMS } from "./social-platforms";
import type { SocialProfiles } from "./types";

export function useSocialProfiles(
  value: SocialProfiles | null,
  onChange: (value: SocialProfiles) => void,
  locationId?: string,
  startPlatform?: string,
) {
  const [editingPlatform, setEditingPlatform] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [attributeProfiles, setAttributeProfiles] = useState<SocialProfiles>(
    {},
  );
  const hasInitialSynced = useRef(false);
  const pendingStart = useRef(startPlatform ?? null);
  // Taken once at mount: the link already saved for the platform to focus, if any.
  const startHadLink = useRef(
    Boolean(
      (value as Record<string, string | null | undefined> | null)?.[
        startPlatform ?? ""
      ],
    ),
  );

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
              SOCIAL_ATTRIBUTE_IDS,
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
          const start = pendingStart.current;
          pendingStart.current = null;
          if (
            start !== null &&
            !socialUrls[start as keyof SocialProfiles] &&
            !startHadLink.current
          ) {
            setEditingPlatform(start);
            setInputValue("");
          }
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

  const handleInputChange = (nextValue: string): void => {
    setInputValue(nextValue);
    setError(null);
  };

  return {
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
  };
}
