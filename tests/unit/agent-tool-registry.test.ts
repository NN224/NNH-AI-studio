import { describe, expect, it } from "@jest/globals";
import { agentTools } from "@/lib/ai/tools";

const EXPECTED_24_TOOLS = [
  "get_reviews_filtered",
  "get_review_by_id",
  "search_reviews_semantically",
  "analyze_review_patterns",
  "get_pending_actions",
  "reply_to_review",
  "generate_multi_strategy_reply",
  "sync_reviews_from_google",
  "toggle_auto_reply_setting",
  "get_location_health",
  "update_profile_field",
  "get_performance_summary",
  "get_urgent_alerts",
  "get_sentiment_overview",
  "update_brand_dna",
  "get_knowledge_base_entries",
  "add_knowledge_entry",
  "update_knowledge_entry",
  "update_location_attributes",
  "get_grouped_attributes",
  "sync_location_to_google",
  "get_media_library",
  "remember_preference",
  "create_post",
];

describe("agent tool registry", () => {
  it("registers exactly the 24 approved tools", () => {
    const registeredNames = Object.keys(agentTools);
    expect(registeredNames).toHaveLength(24);
    expect(registeredNames.sort()).toEqual([...EXPECTED_24_TOOLS].sort());
  });

  it("does not expose direct execution bypass tools to the model", () => {
    expect("execute_reply" in agentTools).toBe(false);
    expect("execute_post" in agentTools).toBe(false);
    expect("execute_location_update" in agentTools).toBe(false);
  });

  it("does not expose pruned/removed tools to the model", () => {
    expect("update_location_info" in agentTools).toBe(false);
    expect("update_notification_preferences" in agentTools).toBe(false);
    expect("get_notification_preferences" in agentTools).toBe(false);
    expect("delete_knowledge_entry" in agentTools).toBe(false);
    expect("update_report_settings" in agentTools).toBe(false);
    expect("get_report_settings" in agentTools).toBe(false);
    expect("get_recent_reviews" in agentTools).toBe(false);
    expect("get_daily_briefing" in agentTools).toBe(false);
    expect("get_brand_dna" in agentTools).toBe(false);
    expect("get_notifications" in agentTools).toBe(false);
    expect("get_business_stats" in agentTools).toBe(false);
    expect("get_activity_summary" in agentTools).toBe(false);
    expect("get_business_insights" in agentTools).toBe(false);
    expect("detect_anomalies" in agentTools).toBe(false);
    expect("get_ai_insights" in agentTools).toBe(false);
    expect("get_top_issues" in agentTools).toBe(false);
    expect("search_knowledge_base" in agentTools).toBe(false);
    expect("audit_profile" in agentTools).toBe(false);
    expect("get_profile_data" in agentTools).toBe(false);
    expect("search_google_categories" in agentTools).toBe(false);
    expect("recall_context" in agentTools).toBe(false);
    expect("get_preference" in agentTools).toBe(false);
    expect("get_review_context" in agentTools).toBe(false);
    expect("analyze_review_sentiment" in agentTools).toBe(false);
    expect("hybrid_search_reviews" in agentTools).toBe(false);
    expect("find_similar_reviews" in agentTools).toBe(false);
    expect("detect_duplicate_reviews" in agentTools).toBe(false);
    expect("cluster_reviews_by_topic" in agentTools).toBe(false);
    expect("detect_review_patterns" in agentTools).toBe(false);
    expect("get_review_patterns" in agentTools).toBe(false);
    expect("create_internal_ticket" in agentTools).toBe(false);
    expect("mark_pattern_addressed" in agentTools).toBe(false);
  });

  it("keeps preview-first mutating tools available", () => {
    expect("reply_to_review" in agentTools).toBe(true);
    expect("sync_reviews_from_google" in agentTools).toBe(true);
    expect("toggle_auto_reply_setting" in agentTools).toBe(true);
    expect("update_profile_field" in agentTools).toBe(true);
    expect("update_brand_dna" in agentTools).toBe(true);
    expect("add_knowledge_entry" in agentTools).toBe(true);
    expect("update_knowledge_entry" in agentTools).toBe(true);
    expect("update_location_attributes" in agentTools).toBe(true);
    expect("sync_location_to_google" in agentTools).toBe(true);
    expect("remember_preference" in agentTools).toBe(true);
    expect("create_post" in agentTools).toBe(true);
  });
});
