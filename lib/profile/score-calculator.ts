/**
 * Profile Score Calculator
 *
 * Calculates profile completeness score based on various sections
 */

import type { SocialProfiles } from "@/components/locations/social-profiles-editor";

export interface ProfileSection {
  id: string;
  name: string;
  score: number; // 0-100
  maxScore: number;
  status: "complete" | "incomplete" | "needs_improvement";
  improvements: ProfileImprovement[];
}

export interface ProfileImprovement {
  id: string;
  title: string;
  description: string;
  points: number;
  priority: "high" | "medium" | "low";
  actionType: "fix" | "add" | "improve";
  field: string;
  currentValue?: string | number;
  targetValue?: string | number;
}

export interface ProfileScoreResult {
  totalScore: number;
  maxScore: number;
  percentage: number;
  status: "excellent" | "good" | "needs_work" | "poor";
  sections: ProfileSection[];
  improvements: ProfileImprovement[];
  stats: {
    completedFields: number;
    totalFields: number;
    improvementsCount: number;
    socialConnected: number;
    socialTotal: number;
  };
}

interface LocationData {
  locationName: string;
  primaryCategory: string | null;
  additionalCategories: Array<{
    displayName: string;
    categoryId: string;
  }> | null;
  phone: string | null;
  websiteUrl: string | null;
  description: string | null;
  address: {
    addressLines?: string[] | null;
    locality?: string | null;
    administrativeArea?: string | null;
    regionCode?: string | null;
  } | null;
  latitude?: string | null;
  longitude?: string | null;
  serviceArea: unknown | null;
  socialProfiles: SocialProfiles | null;
  metadata: {
    logoUrl?: string | null;
    coverUrl?: string | null;
    mapsUri?: string | null;
  } | null;
}

const SOCIAL_PLATFORMS = [
  "facebook",
  "instagram",
  "twitter",
  "youtube",
  "linkedin",
  "pinterest",
  "tiktok",
  "whatsapp",
];

const DESCRIPTION_MIN_LENGTH = 150;
const DESCRIPTION_OPTIMAL_LENGTH = 400;

export function calculateProfileScore(
  location: LocationData,
): ProfileScoreResult {
  const sections: ProfileSection[] = [];
  const improvements: ProfileImprovement[] = [];

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 1: Basic Information (25 points max)
  // ═══════════════════════════════════════════════════════════════════
  const basicInfoImprovements: ProfileImprovement[] = [];
  let basicInfoScore = 0;
  const basicInfoMax = 25;

  // Business Name (5 points) - Always has it
  if (
    location.locationName !== undefined &&
    location.locationName !== null &&
    location.locationName !== ""
  )
    basicInfoScore += 5;

  // Primary Category (5 points)
  if (
    location.primaryCategory !== undefined &&
    location.primaryCategory !== null &&
    location.primaryCategory !== ""
  ) {
    basicInfoScore += 5;
  } else {
    basicInfoImprovements.push({
      id: "add-category",
      title: "Add Primary Category",
      description: "Set your business category to help customers find you",
      points: 5,
      priority: "high",
      actionType: "add",
      field: "primaryCategory",
    });
  }

  // Additional Categories (5 points)
  if (
    Array.isArray(location.additionalCategories) &&
    location.additionalCategories.length > 0
  ) {
    basicInfoScore += 5;
  } else {
    basicInfoImprovements.push({
      id: "add-additional-categories",
      title: "Add Additional Categories",
      description: "Add more categories to appear in more search results",
      points: 5,
      priority: "medium",
      actionType: "add",
      field: "additionalCategories",
    });
  }

  // Phone (5 points)
  if (
    location.phone !== undefined &&
    location.phone !== null &&
    location.phone !== ""
  ) {
    basicInfoScore += 5;
  } else {
    basicInfoImprovements.push({
      id: "add-phone",
      title: "Add Phone Number",
      description: "Let customers contact you directly",
      points: 5,
      priority: "high",
      actionType: "add",
      field: "phone",
    });
  }

  // Website (5 points)
  if (
    location.websiteUrl !== undefined &&
    location.websiteUrl !== null &&
    location.websiteUrl !== ""
  ) {
    basicInfoScore += 5;
  } else {
    basicInfoImprovements.push({
      id: "add-website",
      title: "Add Website URL",
      description: "Link to your website for more information",
      points: 5,
      priority: "medium",
      actionType: "add",
      field: "websiteUrl",
    });
  }

  sections.push({
    id: "basic-info",
    name: "Basic Information",
    score: basicInfoScore,
    maxScore: basicInfoMax,
    status:
      basicInfoScore === basicInfoMax
        ? "complete"
        : basicInfoScore >= basicInfoMax * 0.8
          ? "needs_improvement"
          : "incomplete",
    improvements: basicInfoImprovements,
  });
  improvements.push(...basicInfoImprovements);

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 2: Location & Service Area (15 points max)
  // ═══════════════════════════════════════════════════════════════════
  const locationImprovements: ProfileImprovement[] = [];
  let locationScore = 0;
  const locationMax = 15;

  // Address (5 points)
  const addrLines = location.address?.addressLines;
  const locality = location.address?.locality;
  const hasAddress =
    (Array.isArray(addrLines) && addrLines.length > 0) ||
    (locality !== undefined && locality !== null && locality !== "");
  if (hasAddress) {
    locationScore += 5;
  } else {
    locationImprovements.push({
      id: "add-address",
      title: "Add Business Address",
      description: "Help customers find your physical location",
      points: 5,
      priority: "high",
      actionType: "add",
      field: "address",
    });
  }

  // Coordinates (5 points)
  const lat = location.latitude;
  const lng = location.longitude;
  const hasLat = lat !== undefined && lat !== null && String(lat).trim() !== "";
  const hasLng = lng !== undefined && lng !== null && String(lng).trim() !== "";
  if (hasLat && hasLng) {
    locationScore += 5;
  }

  // Service Area (5 points)
  if (location.serviceArea !== undefined && location.serviceArea !== null) {
    locationScore += 5;
  } else {
    locationImprovements.push({
      id: "add-service-area",
      title: "Define Service Area",
      description: "Specify the areas you serve to reach more customers",
      points: 5,
      priority: "low",
      actionType: "add",
      field: "serviceArea",
    });
  }

  sections.push({
    id: "location",
    name: "Location & Service Area",
    score: locationScore,
    maxScore: locationMax,
    status:
      locationScore === locationMax
        ? "complete"
        : locationScore >= locationMax * 0.8
          ? "needs_improvement"
          : "incomplete",
    improvements: locationImprovements,
  });
  improvements.push(...locationImprovements);

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 3: Business Description (20 points max)
  // ═══════════════════════════════════════════════════════════════════
  const descriptionImprovements: ProfileImprovement[] = [];
  let descriptionScore = 0;
  const descriptionMax = 20;

  if (
    location.description !== undefined &&
    location.description !== null &&
    location.description !== ""
  ) {
    const descLength = location.description.length;

    if (descLength >= DESCRIPTION_OPTIMAL_LENGTH) {
      descriptionScore = 20;
    } else if (descLength >= DESCRIPTION_MIN_LENGTH) {
      // Partial score based on length
      descriptionScore =
        10 + Math.floor((descLength / DESCRIPTION_OPTIMAL_LENGTH) * 10);
      descriptionImprovements.push({
        id: "expand-description",
        title: "Expand Your Description",
        description: `Your description is ${descLength} characters. Top-performing profiles have ${DESCRIPTION_OPTIMAL_LENGTH}+ characters. Add more keywords for better SEO.`,
        points: 20 - descriptionScore,
        priority: "medium",
        actionType: "improve",
        field: "description",
        currentValue: descLength,
        targetValue: DESCRIPTION_OPTIMAL_LENGTH,
      });
    } else {
      descriptionScore = Math.floor((descLength / DESCRIPTION_MIN_LENGTH) * 10);
      descriptionImprovements.push({
        id: "expand-description",
        title: "Expand Your Description",
        description: `Your description is too short (${descLength} chars). Add more details about your business, services, and unique value.`,
        points: 20 - descriptionScore,
        priority: "high",
        actionType: "improve",
        field: "description",
        currentValue: descLength,
        targetValue: DESCRIPTION_OPTIMAL_LENGTH,
      });
    }
  } else {
    descriptionImprovements.push({
      id: "add-description",
      title: "Add Business Description",
      description:
        "Tell customers what makes your business unique. This significantly improves your local SEO.",
      points: 20,
      priority: "high",
      actionType: "add",
      field: "description",
    });
  }

  sections.push({
    id: "description",
    name: "Business Description",
    score: descriptionScore,
    maxScore: descriptionMax,
    status:
      descriptionScore === descriptionMax
        ? "complete"
        : descriptionScore >= descriptionMax * 0.8
          ? "needs_improvement"
          : "incomplete",
    improvements: descriptionImprovements,
  });
  improvements.push(...descriptionImprovements);

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 4: Gallery & Branding (20 points max)
  // ═══════════════════════════════════════════════════════════════════
  const brandingImprovements: ProfileImprovement[] = [];
  let brandingScore = 0;
  const brandingMax = 20;

  // Logo (10 points)
  const logoUrl = location.metadata?.logoUrl;
  if (logoUrl !== undefined && logoUrl !== null && logoUrl !== "") {
    brandingScore += 10;
  } else {
    brandingImprovements.push({
      id: "add-logo",
      title: "Upload Business Logo",
      description: "A professional logo builds trust and brand recognition",
      points: 10,
      priority: "high",
      actionType: "add",
      field: "logo",
    });
  }

  // Cover Photo (10 points)
  const coverUrl = location.metadata?.coverUrl;
  if (coverUrl !== undefined && coverUrl !== null && coverUrl !== "") {
    brandingScore += 10;
  } else {
    brandingImprovements.push({
      id: "add-cover",
      title: "Add Cover Photo",
      description: "Showcase your business with an attractive cover image",
      points: 10,
      priority: "medium",
      actionType: "add",
      field: "cover",
    });
  }

  sections.push({
    id: "branding",
    name: "Gallery & Branding",
    score: brandingScore,
    maxScore: brandingMax,
    status:
      brandingScore === brandingMax
        ? "complete"
        : brandingScore >= brandingMax * 0.8
          ? "needs_improvement"
          : "incomplete",
    improvements: brandingImprovements,
  });
  improvements.push(...brandingImprovements);

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 5: Social Profiles (20 points max)
  // ═══════════════════════════════════════════════════════════════════
  const socialImprovements: ProfileImprovement[] = [];
  let socialScore = 0;
  const socialMax = 20;

  const connectedSocials: string[] = [];
  const missingSocials: string[] = [];

  SOCIAL_PLATFORMS.forEach((platform) => {
    const url = location.socialProfiles?.[platform as keyof SocialProfiles];
    if (url !== undefined && url !== null && url !== "") {
      connectedSocials.push(platform);
    } else {
      missingSocials.push(platform);
    }
  });

  // Points per connected social (max 20 points).
  // We consider 4 profiles as "fully optimized" (5 points each).
  socialScore = Math.min(20, connectedSocials.length * 5);

  const hasMissing = missingSocials.length > 0;
  const needsMore = connectedSocials.length < 4;
  if (hasMissing && needsMore) {
    const priorityMissing = missingSocials.slice(0, 2);
    socialImprovements.push({
      id: "connect-socials",
      title: "Connect More Social Profiles",
      description: `You have ${connectedSocials.length} social profiles connected. Adding ${priorityMissing.map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(" and ")} can increase your reach.`,
      points: Math.min(10, (4 - connectedSocials.length) * 5),
      priority: connectedSocials.length < 3 ? "high" : "low",
      actionType: "add",
      field: "socialProfiles",
      currentValue: connectedSocials.length,
      targetValue: 4,
    });
  }

  sections.push({
    id: "social",
    name: "Social Profiles",
    score: socialScore,
    maxScore: socialMax,
    status:
      socialScore === socialMax
        ? "complete"
        : socialScore >= socialMax * 0.75
          ? "needs_improvement"
          : "incomplete",
    improvements: socialImprovements,
  });
  improvements.push(...socialImprovements);

  // ═══════════════════════════════════════════════════════════════════
  // Calculate Total Score
  // ═══════════════════════════════════════════════════════════════════
  const totalScore = sections.reduce((sum, s) => sum + s.score, 0);
  const maxScore = sections.reduce((sum, s) => sum + s.maxScore, 0);
  const percentage = Math.round((totalScore / maxScore) * 100);

  // Determine status
  let status: ProfileScoreResult["status"];
  if (percentage >= 90) {
    status = "excellent";
  } else if (percentage >= 70) {
    status = "good";
  } else if (percentage >= 50) {
    status = "needs_work";
  } else {
    status = "poor";
  }

  // Sort improvements by priority and points
  const sortedImprovements = improvements.sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    }
    return b.points - a.points;
  });

  // Calculate stats
  const completedFields = sections.filter(
    (s) => s.status === "complete",
  ).length;
  const totalFields = sections.length;

  return {
    totalScore,
    maxScore,
    percentage,
    status,
    sections,
    improvements: sortedImprovements,
    stats: {
      completedFields,
      totalFields,
      improvementsCount: improvements.length,
      socialConnected: connectedSocials.length,
      socialTotal: SOCIAL_PLATFORMS.length,
    },
  };
}

export function getScoreColor(percentage: number): string {
  if (percentage >= 90) return "text-success";
  if (percentage >= 70) return "text-primary";
  if (percentage >= 50) return "text-warning";
  return "text-destructive";
}

export function getScoreBgColor(percentage: number): string {
  if (percentage >= 90) return "bg-success";
  if (percentage >= 70) return "bg-primary";
  if (percentage >= 50) return "bg-warning";
  return "bg-destructive";
}

export function getStatusLabel(status: ProfileScoreResult["status"]): string {
  switch (status) {
    case "excellent":
      return "Excellent";
    case "good":
      return "Good";
    case "needs_work":
      return "Needs Work";
    case "poor":
      return "Poor";
  }
}

export function getStatusColor(status: ProfileScoreResult["status"]): string {
  switch (status) {
    case "excellent":
      return "text-success bg-success/20";
    case "good":
      return "text-primary bg-primary/20";
    case "needs_work":
      return "text-warning bg-warning/20";
    case "poor":
      return "text-destructive bg-destructive/20";
  }
}
