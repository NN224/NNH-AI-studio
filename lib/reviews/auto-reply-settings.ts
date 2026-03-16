export interface AutoReplyFlags {
  autoReplyPositive: boolean;
  autoReplyNegative: boolean;
}

export interface NormalizedAutoReplyFlags extends AutoReplyFlags {
  usedFallbackScope: boolean;
}

interface NormalizeAutoReplyFlagsInput {
  enabled: boolean;
  settings: Partial<AutoReplyFlags> | null | undefined;
}

/**
 * Keep auto-reply behavior aligned with the UI's default scope.
 * If auto-reply is enabled but the stored scope is empty/invalid, fall back
 * to positive reviews only instead of silently disabling all auto-replies.
 */
export function normalizeAutoReplyFlags({
  enabled,
  settings,
}: NormalizeAutoReplyFlagsInput): NormalizedAutoReplyFlags {
  const autoReplyPositive = settings?.autoReplyPositive === true;
  const autoReplyNegative = settings?.autoReplyNegative === true;

  if (enabled && !autoReplyPositive && !autoReplyNegative) {
    return {
      autoReplyPositive: true,
      autoReplyNegative: false,
      usedFallbackScope: true,
    };
  }

  return {
    autoReplyPositive,
    autoReplyNegative,
    usedFallbackScope: false,
  };
}
