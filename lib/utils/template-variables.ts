// lib/utils/template-variables.ts
/**
 * Template Variables Utility
 *
 * This module handles template variable substitution for review reply templates.
 * Separated from server actions to avoid "use server" restrictions on sync functions.
 */

export interface TemplateVariable {
  key: string;
  label: string;
  description: string;
  example: string;
}

export const TEMPLATE_VARIABLES: TemplateVariable[] = [
  {
    key: "{{reviewer_name}}",
    label: "Reviewer Name",
    description: "The name of the reviewer",
    example: "Ahmed",
  },
  {
    key: "{{business_name}}",
    label: "Business Name",
    description: "Your business name",
    example: "Al Shaam Restaurant",
  },
  {
    key: "{{rating}}",
    label: "Rating",
    description: "The star rating (1-5)",
    example: "5",
  },
  {
    key: "{{stars}}",
    label: "Stars",
    description: "Star emojis based on rating",
    example: "⭐⭐⭐⭐⭐",
  },
];

/**
 * Apply template variables to content
 *
 * Replaces placeholders like {{reviewer_name}} with actual values.
 */
export function applyTemplateVariables(
  content: string,
  variables: {
    reviewerName?: string;
    businessName?: string;
    rating?: number;
  },
): string {
  let result = content;

  // Replace reviewer name
  if (
    variables.reviewerName !== undefined &&
    variables.reviewerName.length > 0
  ) {
    result = result.replace(/\{\{reviewer_name\}\}/g, variables.reviewerName);
  }

  // Replace business name
  if (
    variables.businessName !== undefined &&
    variables.businessName.length > 0
  ) {
    result = result.replace(/\{\{business_name\}\}/g, variables.businessName);
  }

  // Replace rating
  if (variables.rating !== undefined) {
    result = result.replace(/\{\{rating\}\}/g, String(variables.rating));

    // Replace stars with emoji
    const stars = "⭐".repeat(variables.rating);
    result = result.replace(/\{\{stars\}\}/g, stars);
  }

  return result;
}
