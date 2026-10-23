// lib/utils/template-variables.ts
/**
 * Template Variables Utility
 *
 * This module handles template variable definitions and metadata.
 * The actual variable substitution is handled in the server actions.
 *
 * Supported Variables:
 * - {{reviewer_name}} - Full reviewer name
 * - {{first_name}} - First name only
 * - {{business_name}} - Business name
 * - {{rating}} - Numeric rating (1-5)
 * - {{stars}} - Star emojis based on rating
 * - {{review_snippet}} - First 50 chars of review
 * - {{time_greeting}} - Time-based greeting
 */

interface TemplateVariable {
  key: string;
  label: string;
  labelAr: string;
  description: string;
  descriptionAr: string;
  example: string;
  exampleAr: string;
}

export const TEMPLATE_VARIABLES: TemplateVariable[] = [
  {
    key: "{{reviewer_name}}",
    label: "Reviewer Name",
    labelAr: "اسم المراجع",
    description: "The full name of the reviewer",
    descriptionAr: "الاسم الكامل للمراجع",
    example: "Ahmed Al-Rashid",
    exampleAr: "أحمد الراشد",
  },
  {
    key: "{{first_name}}",
    label: "First Name",
    labelAr: "الاسم الأول",
    description: "The first name of the reviewer only",
    descriptionAr: "الاسم الأول للمراجع فقط",
    example: "Ahmed",
    exampleAr: "أحمد",
  },
  {
    key: "{{business_name}}",
    label: "Business Name",
    labelAr: "اسم المحل",
    description: "Your business name",
    descriptionAr: "اسم محلك التجاري",
    example: "Al Shaam Restaurant",
    exampleAr: "مطعم الشام",
  },
  {
    key: "{{rating}}",
    label: "Rating",
    labelAr: "التقييم",
    description: "The star rating (1-5)",
    descriptionAr: "التقييم بالنجوم (1-5)",
    example: "5",
    exampleAr: "5",
  },
  {
    key: "{{stars}}",
    label: "Stars",
    labelAr: "النجوم",
    description: "Star emojis based on rating",
    descriptionAr: "رموز النجوم حسب التقييم",
    example: "⭐⭐⭐⭐⭐",
    exampleAr: "⭐⭐⭐⭐⭐",
  },
  {
    key: "{{review_snippet}}",
    label: "Review Snippet",
    labelAr: "مقتطف المراجعة",
    description: "First 50 characters of the review",
    descriptionAr: "أول 50 حرف من المراجعة",
    example: "The food was amazing and...",
    exampleAr: "الطعام كان رائعاً و...",
  },
  {
    key: "{{time_greeting}}",
    label: "Time Greeting",
    labelAr: "تحية الوقت",
    description: "Greeting based on time of day",
    descriptionAr: "تحية حسب وقت اليوم",
    example: "Good morning",
    exampleAr: "صباح الخير",
  },
];

