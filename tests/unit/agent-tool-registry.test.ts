import { describe, expect, it } from "@jest/globals";
import { agentTools } from "@/lib/ai/tools";

describe("agent tool registry", () => {
  it("does not expose direct execution bypass tools to the model", () => {
    expect("execute_reply" in agentTools).toBe(false);
    expect("execute_post" in agentTools).toBe(false);
    expect("execute_location_update" in agentTools).toBe(false);
  });

  it("keeps preview-first mutating tools available", () => {
    expect("reply_to_review" in agentTools).toBe(true);
    expect("delete_post" in agentTools).toBe(true);
    expect("create_post" in agentTools).toBe(true);
    expect("update_profile_field" in agentTools).toBe(true);
    expect("update_location_info" in agentTools).toBe(true);
    expect("update_notification_preferences" in agentTools).toBe(true);
    expect("remember_preference" in agentTools).toBe(true);
    expect("update_brand_dna" in agentTools).toBe(true);
    expect("add_knowledge_entry" in agentTools).toBe(true);
    expect("update_knowledge_entry" in agentTools).toBe(true);
    expect("delete_knowledge_entry" in agentTools).toBe(true);
    expect("add_tracked_keyword" in agentTools).toBe(true);
    expect("delete_tracked_keyword" in agentTools).toBe(true);
    expect("add_competitor" in agentTools).toBe(true);
    expect("remove_competitor" in agentTools).toBe(true);
    expect("update_report_settings" in agentTools).toBe(true);
    expect("update_location_attributes" in agentTools).toBe(true);
    expect("setup_geo_grid" in agentTools).toBe(true);
    expect("run_geo_grid_check" in agentTools).toBe(true);
    expect("sync_location_to_google" in agentTools).toBe(true);
  });
});
