export type AutoReplyScope = "all" | "positive_only" | "negative_only";

export interface AutoReplyState {
  enabled: boolean;
  scope: AutoReplyScope;
}

export interface AutoReplyInitialPreferences {
  autonomousEnabled: boolean;
  autoReplyPositive: boolean;
  autoReplyNegative: boolean;
}

export interface AutoReplyStats {
  repliesSentToday: number;
  pendingApproval: number;
}

export interface UnrepliedData {
  count: number;
  reviewIds: string[];
  positiveCount: number;
  negativeCount: number;
}

export function deriveScope(
  autoReplyPositive: boolean,
  autoReplyNegative: boolean,
): AutoReplyScope {
  if (autoReplyPositive && autoReplyNegative) return "all";
  if (autoReplyNegative) return "negative_only";
  return "positive_only"; // default
}

export function scopeToFlags(scope: AutoReplyScope): {
  autoReplyPositive: boolean;
  autoReplyNegative: boolean;
} {
  switch (scope) {
    case "all":
      return { autoReplyPositive: true, autoReplyNegative: true };
    case "positive_only":
      return { autoReplyPositive: true, autoReplyNegative: false };
    case "negative_only":
      return { autoReplyPositive: false, autoReplyNegative: true };
  }
}

export function scopeDescription(
  scope: AutoReplyScope,
  t: (key: string) => string,
): string {
  switch (scope) {
    case "all":
      return t("desc_all");
    case "positive_only":
      return t("desc_positive");
    case "negative_only":
      return t("desc_negative");
  }
}
