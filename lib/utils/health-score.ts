import type { LocationDetail } from "@/app/data/locations";

// ============================================================================
// Types
// ============================================================================

export interface HealthItem {
  key: string;
  label: string;
  completed: boolean;
  priority: "high" | "medium" | "low";
}

export interface HealthScoreResult {
  score: number;
  status: "excellent" | "good" | "needs_attention" | "critical";
  items: HealthItem[];
  completedCount: number;
  totalCount: number;
}

// ============================================================================
// Calculator
// ============================================================================

/**
 * Single source of truth for profile health score.
 * Uses weighted scoring: high=3, medium=2, low=1.
 */
export function calculateHealthScore(
  location: LocationDetail,
): HealthScoreResult {
  const items: HealthItem[] = [
    // High Priority (Essential)
    {
      key: "phone",
      label: "phone_number",
      completed: Boolean(location.phone),
      priority: "high",
    },
    {
      key: "website",
      label: "website",
      completed: Boolean(location.websiteUrl),
      priority: "high",
    },
    {
      key: "description",
      label: "description",
      completed:
        Boolean(location.description) &&
        location.description !== null &&
        location.description.length > 50,
      priority: "high",
    },
    {
      key: "hours",
      label: "business_hours",
      completed: Boolean(location.regularHours),
      priority: "high",
    },
    {
      key: "address",
      label: "address",
      completed: Boolean(location.address?.addressLines?.length),
      priority: "high",
    },

    // Medium Priority
    {
      key: "logo",
      label: "logo",
      completed:
        (location.logoUrl ?? "") !== "" ||
        (location.metadata?.logoUrl ?? "") !== "",
      priority: "medium",
    },
    {
      key: "cover",
      label: "cover_photo",
      completed: (location.coverUrl ?? "") !== "",
      priority: "medium",
    },
    {
      key: "category",
      label: "primary_category",
      completed: (location.primaryCategory ?? "") !== "",
      priority: "medium",
    },

    // Low Priority
    {
      key: "additional_categories",
      label: "additional_categories",
      completed:
        Boolean(location.additionalCategories) &&
        location.additionalCategories !== null &&
        location.additionalCategories.length > 0,
      priority: "low",
    },
    {
      key: "social",
      label: "social_profiles",
      completed:
        Boolean(location.socialProfiles) &&
        location.socialProfiles !== null &&
        Object.values(location.socialProfiles).some(
          (v) => typeof v === "string" && v.trim() !== "",
        ),
      priority: "low",
    },
    {
      key: "service_area",
      label: "service_area",
      completed: Boolean(location.serviceArea),
      priority: "low",
    },
  ];

  const completedCount = items.filter((item) => item.completed).length;
  const totalCount = items.length;

  const weights = { high: 3, medium: 2, low: 1 };
  let weightedScore = 0;
  let totalWeight = 0;

  items.forEach((item) => {
    const weight = weights[item.priority];
    totalWeight += weight;
    if (item.completed) weightedScore += weight;
  });

  const score = Math.round((weightedScore / totalWeight) * 100);

  const status: HealthScoreResult["status"] =
    score >= 90
      ? "excellent"
      : score >= 70
        ? "good"
        : score >= 50
          ? "needs_attention"
          : "critical";

  return { score, status, items, completedCount, totalCount };
}
