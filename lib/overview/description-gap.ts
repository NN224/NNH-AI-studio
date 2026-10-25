// lib/overview/description-gap.ts
// Detects the profile description gap from the profile score tasks.

import type { ProfileImprovement } from "@/lib/profile/score-calculator";

interface DescriptionGap {
  /** Current description length; 0 when the description is missing. */
  length: number;
}

const DESCRIPTION_TASK_IDS = new Set(["add-description", "expand-description"]);

export function getDescriptionGap(
  improvements: ProfileImprovement[],
): DescriptionGap | null {
  const task = improvements.find((i) => DESCRIPTION_TASK_IDS.has(i.id));
  if (task === undefined) return null;
  return {
    length: typeof task.currentValue === "number" ? task.currentValue : 0,
  };
}
