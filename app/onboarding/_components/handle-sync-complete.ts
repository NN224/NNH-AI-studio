import type React from "react";
import { useTranslations } from "next-intl";
import { completeOnboardingAction } from "@/app/actions/auth";
import { PROFILE_PICKER_HREF } from "@/lib/locations/add-location-action";
import type { TerminalLog, SyncProgress } from "../types";

// Translation function type
export type TranslateFunction = ReturnType<
  typeof useTranslations<"onboarding">
>;

/**
 * The first sync found profiles but imported none (several, or the plan had
 * no room): onboarding is done and the customer chooses on the locations page.
 */
export async function goToProfilePicker(
  log: (text: string, type: TerminalLog["type"]) => void,
  t: TranslateFunction,
  unimportedCount: number,
): Promise<void> {
  log(
    `  ✓ ${t("terminal_choose_profiles", { count: unimportedCount })}`,
    "success",
  );
  await completeOnboardingAction();
  window.location.href = PROFILE_PICKER_HREF;
}

// Helper function to handle sync completion
export async function handleSyncComplete(
  log: (text: string, type: TerminalLog["type"]) => void,
  delay: (ms: number) => Promise<unknown>,
  setSyncProgress: React.Dispatch<React.SetStateAction<SyncProgress>>,
  setTerminalLogs: React.Dispatch<React.SetStateAction<TerminalLog[]>>,
  t: TranslateFunction,
  locationsCount: number,
  reviewsCount: number,
  mediaCount: number,
  socialCount: number,
): Promise<void> {
  setSyncProgress((prev) => ({
    ...prev,
    step: "finalizing",
    progress: 85,
  }));

  // Update reviews progress line to show completion
  setTerminalLogs((prev) =>
    prev.map((l) =>
      l.id === "reviews-progress"
        ? {
            ...l,
            text: `     ✓ ${t("terminal_reviews_synced_complete", { count: reviewsCount })}`,
            type: "success" as const,
          }
        : l,
    ),
  );

  // Show sync complete stats
  log("", "info");
  log("┌───────────────────────────────────────────────────┐", "divider");
  log(`│  ✅ ${t("terminal_data_sync_complete").padEnd(44)}│`, "success");
  log("├───────────────────────────────────────────────────┤", "divider");
  log(
    `│  📍 ${t("step_locations").padEnd(14)} ${String(locationsCount).padStart(3)} ${t("terminal_synced").padEnd(21)}│`,
    "stats",
  );
  log(
    `│  ⭐ ${t("step_reviews").padEnd(14)} ${String(reviewsCount).padStart(3)} ${t("terminal_imported").padEnd(21)}│`,
    "stats",
  );
  if (mediaCount > 0) {
    log(
      `│  📸 ${t("step_media").padEnd(14)} ${String(mediaCount).padStart(3)} ${t("terminal_photos").padEnd(21)}│`,
      "stats",
    );
  }
  if (socialCount > 0) {
    log(
      `│  👥 ${t("terminal_social").padEnd(14)} ${String(socialCount).padStart(3)} ${t("terminal_profiles").padEnd(21)}│`,
      "stats",
    );
  }
  log("└───────────────────────────────────────────────────┘", "divider");

  await delay(600);

  // Show AI Setup section
  log("", "info");
  log("┌───────────────────────────────────────────────────┐", "divider");
  log(`│  🧬 ${t("terminal_setting_up_ai").padEnd(44)}│`, "info");
  log("└───────────────────────────────────────────────────┘", "divider");
  log("", "info");

  await delay(400);
  log(`  ✓ ${t("terminal_business_type_detected")}`, "success");
  await delay(300);
  log(`  ✓ ${t("terminal_voice_configured")}`, "success");
  await delay(300);
  log(`  ✓ ${t("terminal_policies_applied")}`, "success");

  setSyncProgress((prev) => ({ ...prev, progress: 90 }));
  await delay(500);

  // Show FAQ generation
  log("", "info");
  log(`  📚 ${t("terminal_generating_faq")}`, "info");
  await delay(400);
  log(`     ✓ ${t("terminal_faq_created")}`, "success");
  await delay(300);
  log(`     ✓ ${t("terminal_embeddings_generated")}`, "success");

  setSyncProgress((prev) => ({ ...prev, progress: 95 }));
  await delay(400);

  // Show SEO & Signature
  log("", "info");
  log(`  🔍 ${t("terminal_seo_setup")}`, "info");
  await delay(300);
  log(`     ✓ ${t("terminal_keywords_extracted")}`, "success");
  await delay(300);
  log(`     ✓ ${t("terminal_signature_generated")}`, "success");

  await delay(600);
  setSyncProgress((prev) => ({
    ...prev,
    step: "complete",
    progress: 100,
  }));

  // Final success message
  log("", "info");
  log("┌───────────────────────────────────────────────────┐", "divider");
  log(`│  🎉 ${t("terminal_setup_complete").padEnd(44)}│`, "success");
  log("└───────────────────────────────────────────────────┘", "divider");
  log("", "info");
  log("$ nnh dashboard --launch", "command");
  log("", "info");
  log(`🚀 ${t("terminal_launching_dashboard")}`, "success");

  await completeOnboardingAction();

  await delay(1200);
  window.location.href = "/dashboard";
}
