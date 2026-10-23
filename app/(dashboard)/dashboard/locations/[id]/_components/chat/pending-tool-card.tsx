"use client";

import React from "react";
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Wrench,
  Search,
  Database,
  BarChart3,
  Bell,
  Brain,
} from "lucide-react";
import { useTranslations } from "next-intl";

// ============================================================================
// Tool Icon Mapping (Supported reduced tool set)
// ============================================================================

const TOOL_ICONS: Record<string, typeof Wrench> = {
  get_reviews_filtered: Search,
  get_review_by_id: Search,
  search_reviews_semantically: Search,
  analyze_review_patterns: BarChart3,
  get_pending_actions: Bell,
  reply_to_review: CheckCircle2,
  generate_multi_strategy_reply: Brain,
  sync_reviews_from_google: Wrench,
  toggle_auto_reply_setting: CheckCircle2,
  get_location_health: BarChart3,
  update_profile_field: Wrench,
  get_performance_summary: BarChart3,
  get_urgent_alerts: AlertCircle,
  get_sentiment_overview: Brain,
  update_brand_dna: Brain,
  get_knowledge_base_entries: Database,
  add_knowledge_entry: Database,
  update_knowledge_entry: Database,
  update_location_attributes: Wrench,
  get_grouped_attributes: Wrench,
  get_media_library: Database,
  remember_preference: Database,
  create_post: CheckCircle2,
};

const TOOL_LABEL_KEYS: Record<string, string> = {
  get_reviews_filtered: "tool_label_get_reviews_filtered",
  get_review_by_id: "tool_label_get_review_by_id",
  search_reviews_semantically: "tool_label_search_reviews_semantically",
  analyze_review_patterns: "tool_label_detect_review_patterns",
  get_pending_actions: "tool_label_get_pending_actions",
  reply_to_review: "tool_label_reply_to_review",
  generate_multi_strategy_reply: "tool_label_generate_multi_strategy_reply",
  sync_reviews_from_google: "tool_label_sync_reviews_from_google",
  toggle_auto_reply_setting: "tool_label_toggle_auto_reply_setting",
  get_location_health: "tool_label_get_location_health",
  update_profile_field: "tool_label_update_profile_field",
  get_performance_summary: "tool_label_get_performance_summary",
  get_urgent_alerts: "tool_label_get_urgent_alerts",
  get_sentiment_overview: "tool_label_get_sentiment_overview",
  update_brand_dna: "tool_label_update_brand_dna",
  get_knowledge_base_entries: "tool_label_get_knowledge_base_entries",
  add_knowledge_entry: "tool_label_add_knowledge_entry",
  update_knowledge_entry: "tool_label_update_knowledge_entry",
  update_location_attributes: "tool_label_update_location_attributes",
  get_grouped_attributes: "tool_label_get_grouped_attributes",
  get_media_library: "tool_label_get_media_library",
  remember_preference: "tool_label_remember_preference",
  create_post: "tool_label_create_post",
};

// ============================================================================
// Pending Tool Card (Loading State)
// ============================================================================

export function PendingToolCard({
  toolName,
}: {
  toolName: string;
}): React.JSX.Element {
  const t = useTranslations("agent");
  const Icon = TOOL_ICONS[toolName] ?? Wrench;
  const labelKey = TOOL_LABEL_KEYS[toolName];
  const label = labelKey
    ? t(labelKey)
    : t("tool_label_unknown", { tool: toolName.replace(/_/g, " ") });

  return (
    <div className="flex items-center gap-2 py-0.5 text-sm text-ui-7">
      <Loader2 className="size-3.5 shrink-0 animate-spin motion-reduce:animate-none" />
      <Icon className="size-3.5 shrink-0 text-ui-6" />
      <span>{t("tool_label_loading", { label })}</span>
    </div>
  );
}
