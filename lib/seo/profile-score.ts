/**
 * SEO Profile Strength Calculator
 * Calculates a score (0-100) based on completeness of Google Business Profile
 */

interface LocationData {
  locationName?: string | null;
  primaryCategory?: string | null;
  address?: {
    addressLines?: string[] | null;
    locality?: string | null;
    administrativeArea?: string | null;
  } | null;
  phone?: string | null;
  websiteUrl?: string | null;
  regularHours?: {
    periods?: Array<unknown> | null;
  } | null;
  description?: string | null;
  metadata?: {
    logoUrl?: string | null;
    coverUrl?: string | null;
  } | null;
}

export interface ProfileStrengthResult {
  score: number;
  status: {
    label: string;
    color: string;
  };
  missingFields: string[];
  /** Formatted string like "82% · Strong" for use on cards */
  displayString: string;
  /** Detailed breakdown of each field with weight and status */
  breakdown: Array<{
    field: string;
    weight: number;
    earned: number;
    completed: boolean;
    tip: string;
  }>;
}

/**
 * Section status for UI display
 */
export interface SectionStatus {
  status: 'complete' | 'needs-improvement' | 'missing';
  label: string;
  color: string;
  bgColor: string;
  reason: string;
  missingItems: Array<{
    field: string;
    action: string;
    targetId: string;
  }>;
}

// Field weights (must sum to 100)
const FIELD_WEIGHTS = {
  businessName: 10,
  category: 12,
  address: 12,
  phone: 10,
  website: 8,
  hours: 10,
  description: 8, // NEW: Description is important for SEO
  logo: 15,
  cover: 15,
} as const;

// Status thresholds
const STATUS_THRESHOLDS = {
  excellent: { min: 85, label: "Excellent", color: "text-emerald-500" },
  strong: { min: 70, label: "Strong", color: "text-green-500" },
  fair: { min: 50, label: "Fair", color: "text-yellow-500" },
  weak: { min: 0, label: "Weak", color: "text-red-500" },
} as const;

/**
 * Check if address is valid (has at least one address line or locality)
 */
function hasValidAddress(address: LocationData["address"]): boolean {
  if (!address) return false;
  const hasAddressLines = address.addressLines && address.addressLines.length > 0;
  const hasLocality = !!address.locality;
  return hasAddressLines || hasLocality;
}

/**
 * Check if business hours are set
 */
function hasValidHours(regularHours: LocationData["regularHours"]): boolean {
  if (!regularHours) return false;
  return !!(regularHours.periods && regularHours.periods.length > 0);
}

/**
 * Calculate profile strength score and return detailed result
 */
export function calculateProfileStrength(location: LocationData): ProfileStrengthResult {
  let score = 0;
  const missingFields: string[] = [];
  const breakdown: ProfileStrengthResult['breakdown'] = [];

  // Business Name (10%)
  const hasName = !!(location.locationName && location.locationName.trim().length > 0);
  if (hasName) {
    score += FIELD_WEIGHTS.businessName;
  } else {
    missingFields.push("Business Name");
  }
  breakdown.push({
    field: "Business Name",
    weight: FIELD_WEIGHTS.businessName,
    earned: hasName ? FIELD_WEIGHTS.businessName : 0,
    completed: hasName,
    tip: "Your business name helps customers find you"
  });

  // Category (12%)
  const hasCategory = !!(location.primaryCategory && location.primaryCategory.trim().length > 0);
  if (hasCategory) {
    score += FIELD_WEIGHTS.category;
  } else {
    missingFields.push("Category");
  }
  breakdown.push({
    field: "Category",
    weight: FIELD_WEIGHTS.category,
    earned: hasCategory ? FIELD_WEIGHTS.category : 0,
    completed: hasCategory,
    tip: "Categories help Google show your business for relevant searches"
  });

  // Address (12%)
  const hasAddress = hasValidAddress(location.address);
  if (hasAddress) {
    score += FIELD_WEIGHTS.address;
  } else {
    missingFields.push("Address");
  }
  breakdown.push({
    field: "Address",
    weight: FIELD_WEIGHTS.address,
    earned: hasAddress ? FIELD_WEIGHTS.address : 0,
    completed: hasAddress,
    tip: "Complete address improves local search ranking"
  });

  // Phone (10%)
  const hasPhone = !!(location.phone && location.phone.trim().length > 0);
  if (hasPhone) {
    score += FIELD_WEIGHTS.phone;
  } else {
    missingFields.push("Phone Number");
  }
  breakdown.push({
    field: "Phone",
    weight: FIELD_WEIGHTS.phone,
    earned: hasPhone ? FIELD_WEIGHTS.phone : 0,
    completed: hasPhone,
    tip: "Phone number makes it easy for customers to contact you"
  });

  // Website (8%)
  const hasWebsite = !!(location.websiteUrl && location.websiteUrl.trim().length > 0);
  if (hasWebsite) {
    score += FIELD_WEIGHTS.website;
  } else {
    missingFields.push("Website URL");
  }
  breakdown.push({
    field: "Website",
    weight: FIELD_WEIGHTS.website,
    earned: hasWebsite ? FIELD_WEIGHTS.website : 0,
    completed: hasWebsite,
    tip: "Website link drives traffic to your site"
  });

  // Hours (10%)
  const hasHours = hasValidHours(location.regularHours);
  if (hasHours) {
    score += FIELD_WEIGHTS.hours;
  } else {
    missingFields.push("Business Hours");
  }
  breakdown.push({
    field: "Business Hours",
    weight: FIELD_WEIGHTS.hours,
    earned: hasHours ? FIELD_WEIGHTS.hours : 0,
    completed: hasHours,
    tip: "Hours tell customers when you're open"
  });

  // Description (8%)
  const hasFullDescription = !!(location.description && location.description.trim().length >= 50);
  const hasPartialDescription = !!(location.description && location.description.trim().length > 0 && !hasFullDescription);
  let descriptionEarned = 0;
  
  if (hasFullDescription) {
    descriptionEarned = FIELD_WEIGHTS.description;
    score += FIELD_WEIGHTS.description;
  } else if (hasPartialDescription) {
    descriptionEarned = Math.round(FIELD_WEIGHTS.description * 0.5);
    score += descriptionEarned;
    missingFields.push("Description (too short)");
  } else {
    missingFields.push("Description");
  }
  breakdown.push({
    field: "Description",
    weight: FIELD_WEIGHTS.description,
    earned: descriptionEarned,
    completed: hasFullDescription,
    tip: hasPartialDescription ? "Add at least 50 characters for full points" : "Description helps customers understand your business"
  });

  // Logo (15%)
  const hasLogo = !!(location.metadata?.logoUrl && location.metadata.logoUrl.trim().length > 0);
  if (hasLogo) {
    score += FIELD_WEIGHTS.logo;
  } else {
    missingFields.push("Logo");
  }
  breakdown.push({
    field: "Logo",
    weight: FIELD_WEIGHTS.logo,
    earned: hasLogo ? FIELD_WEIGHTS.logo : 0,
    completed: hasLogo,
    tip: "Logo builds brand recognition and trust"
  });

  // Cover Photo (15%)
  const hasCover = !!(location.metadata?.coverUrl && location.metadata.coverUrl.trim().length > 0);
  if (hasCover) {
    score += FIELD_WEIGHTS.cover;
  } else {
    missingFields.push("Cover Photo");
  }
  breakdown.push({
    field: "Cover Photo",
    weight: FIELD_WEIGHTS.cover,
    earned: hasCover ? FIELD_WEIGHTS.cover : 0,
    completed: hasCover,
    tip: "Cover photo makes your profile more attractive"
  });

  // Determine status based on score
  let status: ProfileStrengthResult["status"];
  if (score >= STATUS_THRESHOLDS.excellent.min) {
    status = { label: STATUS_THRESHOLDS.excellent.label, color: STATUS_THRESHOLDS.excellent.color };
  } else if (score >= STATUS_THRESHOLDS.strong.min) {
    status = { label: STATUS_THRESHOLDS.strong.label, color: STATUS_THRESHOLDS.strong.color };
  } else if (score >= STATUS_THRESHOLDS.fair.min) {
    status = { label: STATUS_THRESHOLDS.fair.label, color: STATUS_THRESHOLDS.fair.color };
  } else {
    status = { label: STATUS_THRESHOLDS.weak.label, color: STATUS_THRESHOLDS.weak.color };
  }

  return {
    score,
    status,
    missingFields,
    displayString: `${score}% · ${status.label}`,
    breakdown,
  };
}

/**
 * Calculate section status for Basic Info card
 */
export function getBasicInfoStatus(location: LocationData): SectionStatus {
  const items: SectionStatus['missingItems'] = [];
  let filledCount = 0;
  const totalFields = 4; // name, category, address, description

  if (location.locationName) filledCount++;
  if (location.primaryCategory) filledCount++;
  if (hasValidAddress(location.address)) filledCount++;
  if (location.description && location.description.trim().length > 0) {
    filledCount++;
  } else {
    items.push({ field: 'Description', action: 'Add Description', targetId: 'description' });
  }

  if (filledCount === totalFields) {
    return {
      status: 'complete',
      label: 'Complete',
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10',
      reason: 'All basic information is filled',
      missingItems: [],
    };
  }

  if (filledCount >= 3) {
    return {
      status: 'needs-improvement',
      label: 'Needs Improvement',
      color: 'text-yellow-500',
      bgColor: 'bg-yellow-500/10',
      reason: items.length > 0 ? `Missing: ${items.map(i => i.field).join(', ')}` : 'Almost complete',
      missingItems: items,
    };
  }

  return {
    status: 'missing',
    label: 'Incomplete',
    color: 'text-red-500',
    bgColor: 'bg-red-500/10',
    reason: 'Multiple fields need attention',
    missingItems: items,
  };
}

/**
 * Calculate section status for Contact & Operations card
 */
export function getContactStatus(location: LocationData): SectionStatus {
  const items: SectionStatus['missingItems'] = [];
  let filledCount = 0;
  const totalFields = 3; // phone, website, hours

  if (location.phone && location.phone.trim().length > 0) {
    filledCount++;
  } else {
    items.push({ field: 'Phone', action: 'Add Phone', targetId: 'phone' });
  }

  if (location.websiteUrl && location.websiteUrl.trim().length > 0) {
    filledCount++;
  } else {
    items.push({ field: 'Website', action: 'Add Website', targetId: 'websiteUrl' });
  }

  if (hasValidHours(location.regularHours)) {
    filledCount++;
  } else {
    items.push({ field: 'Hours', action: 'Set Hours', targetId: 'regularHours' });
  }

  if (filledCount === totalFields) {
    return {
      status: 'complete',
      label: 'Complete',
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10',
      reason: 'All contact information is set',
      missingItems: [],
    };
  }

  if (filledCount >= 2) {
    return {
      status: 'needs-improvement',
      label: 'Needs Improvement',
      color: 'text-yellow-500',
      bgColor: 'bg-yellow-500/10',
      reason: `Missing: ${items.map(i => i.field).join(', ')}`,
      missingItems: items,
    };
  }

  return {
    status: 'missing',
    label: 'Incomplete',
    color: 'text-red-500',
    bgColor: 'bg-red-500/10',
    reason: `Add ${items.map(i => i.field.toLowerCase()).join(', ')} to help customers find you`,
    missingItems: items,
  };
}

/**
 * Calculate section status for Media Health card
 */
export function getMediaStatus(location: LocationData): SectionStatus {
  const items: SectionStatus['missingItems'] = [];
  let filledCount = 0;
  const totalFields = 2; // logo, cover

  if (location.metadata?.logoUrl && location.metadata.logoUrl.trim().length > 0) {
    filledCount++;
  } else {
    items.push({ field: 'Logo', action: 'Upload Logo', targetId: 'media-logo' });
  }

  if (location.metadata?.coverUrl && location.metadata.coverUrl.trim().length > 0) {
    filledCount++;
  } else {
    items.push({ field: 'Cover Photo', action: 'Upload Cover', targetId: 'media-cover' });
  }

  if (filledCount === totalFields) {
    return {
      status: 'complete',
      label: 'Complete',
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10',
      reason: 'Logo and cover photo are uploaded',
      missingItems: [],
    };
  }

  if (filledCount === 1) {
    return {
      status: 'needs-improvement',
      label: 'Needs Improvement',
      color: 'text-yellow-500',
      bgColor: 'bg-yellow-500/10',
      reason: `Missing: ${items.map(i => i.field).join(', ')}`,
      missingItems: items,
    };
  }

  return {
    status: 'missing',
    label: 'Missing',
    color: 'text-red-500',
    bgColor: 'bg-red-500/10',
    reason: 'Add photos to make your listing stand out',
    missingItems: items,
  };
}

/**
 * Get a brief recommendation based on missing fields
 */
export function getProfileRecommendation(missingFields: string[]): string {
  if (missingFields.length === 0) {
    return "Your profile is complete! Keep it updated for best results.";
  }
  
  if (missingFields.length === 1) {
    return `Add your ${missingFields[0]} to improve visibility.`;
  }
  
  if (missingFields.length <= 3) {
    return `Add ${missingFields.slice(0, -1).join(", ")} and ${missingFields[missingFields.length - 1]} to boost your profile.`;
  }
  
  return `Your profile needs attention. Add ${missingFields.length} missing fields to improve SEO.`;
}

/**
 * Get actionable message for profile strength
 */
export function getActionableMessage(score: number, missingFields: string[]): string {
  if (score === 100) {
    return "🎉 Perfect! Your profile is fully optimized for Google search.";
  }
  
  if (score >= 85) {
    return `Great job! Complete ${missingFields.length === 1 ? 'this last item' : 'these final items'} below to reach 100%.`;
  }
  
  if (score >= 70) {
    return "Your profile is strong, but completing the sections below will significantly improve your search visibility.";
  }
  
  if (score >= 50) {
    return "Your profile needs attention. Complete the highlighted sections to help customers find your business.";
  }
  
  return "⚠️ Your profile is incomplete. Fill in the required information below to appear in Google search results.";
}

/**
 * Priority order for recommendations (highest impact first)
 */
const RECOMMENDATION_PRIORITY: Record<string, { 
  priority: number; 
  message: string; 
  action: string; 
  targetId: string;
  impact: string;
}> = {
  'Logo': {
    priority: 1,
    message: 'Add a logo to make your business recognizable',
    action: 'Upload Logo',
    targetId: 'media-logo',
    impact: '+15% profile strength'
  },
  'Cover Photo': {
    priority: 2,
    message: 'Add a cover photo to showcase your business',
    action: 'Upload Cover',
    targetId: 'media-cover',
    impact: '+15% profile strength'
  },
  'Business Hours': {
    priority: 3,
    message: 'Set your hours to avoid customer confusion',
    action: 'Set Hours',
    targetId: 'regularHours',
    impact: '+10% profile strength'
  },
  'Phone Number': {
    priority: 4,
    message: 'Add a phone number so customers can reach you',
    action: 'Add Phone',
    targetId: 'phone',
    impact: '+10% profile strength'
  },
  'Description': {
    priority: 5,
    message: 'Add a description to tell customers about your business',
    action: 'Add Description',
    targetId: 'description',
    impact: '+8% profile strength'
  },
  'Description (too short)': {
    priority: 6,
    message: 'Expand your description (at least 50 characters recommended)',
    action: 'Improve Description',
    targetId: 'description',
    impact: '+4% profile strength'
  },
  'Website URL': {
    priority: 7,
    message: 'Add your website to increase trust and traffic',
    action: 'Add Website',
    targetId: 'websiteUrl',
    impact: '+8% profile strength'
  },
  'Category': {
    priority: 8,
    message: 'Set your business category for better search visibility',
    action: 'Set Category',
    targetId: 'category',
    impact: '+12% profile strength'
  },
  'Address': {
    priority: 9,
    message: 'Add your address to appear in local searches',
    action: 'Add Address',
    targetId: 'address',
    impact: '+12% profile strength'
  },
  'Business Name': {
    priority: 10,
    message: 'Your business name is required',
    action: 'Add Name',
    targetId: 'name',
    impact: '+10% profile strength'
  },
};

/**
 * Get the single most important recommended action
 * Returns null if profile is complete
 */
export interface TopRecommendation {
  field: string;
  message: string;
  action: string;
  targetId: string;
  impact: string;
}

export function getTopRecommendation(missingFields: string[]): TopRecommendation | null {
  if (missingFields.length === 0) return null;
  
  // Sort by priority and get the highest priority missing field
  const sorted = missingFields
    .filter(field => RECOMMENDATION_PRIORITY[field])
    .sort((a, b) => 
      (RECOMMENDATION_PRIORITY[a]?.priority ?? 99) - (RECOMMENDATION_PRIORITY[b]?.priority ?? 99)
    );
  
  if (sorted.length === 0) return null;
  
  const topField = sorted[0];
  const config = RECOMMENDATION_PRIORITY[topField];
  
  return {
    field: topField,
    message: config.message,
    action: config.action,
    targetId: config.targetId,
    impact: config.impact,
  };
}
