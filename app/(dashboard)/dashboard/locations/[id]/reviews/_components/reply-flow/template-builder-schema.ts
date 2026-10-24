import { z } from "zod";
import type { MutableRefObject } from "react";
import type { FieldErrors } from "react-hook-form";
import type { useTranslations } from "next-intl";
import type { ReviewTemplate, TemplateContent } from "@/lib/db/schema";
import {
  targetSentiments,
  type TargetSentiment,
  type SupportedLanguage,
} from "@/lib/validations/review-templates";

export type ContentFieldKey = "contentEn" | "contentAr" | "contentRu";

export const hasValue = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== "";

export const MIN_VARIANT_LENGTH = 10;
const MAX_VARIANT_LENGTH = 2000;
const MAX_VARIANTS_PER_LANGUAGE = 20;

export const sentimentOptions: Array<{
  value: TargetSentiment;
  labelKey: string;
  color: string;
}> = [
  {
    value: "all",
    labelKey: "sentiment_all",
    color: "bg-ui-10 text-ui-4 dark:bg-ui-3 dark:text-ui-8",
  },
  {
    value: "positive",
    labelKey: "sentiment_positive",
    color:
      "bg-success-bg/10 text-success dark:bg-success-bg/10 dark:text-success",
  },
  {
    value: "neutral",
    labelKey: "sentiment_neutral",
    color:
      "bg-warning-bg/10 text-warning dark:bg-warning-bg/10 dark:text-warning",
  },
  {
    value: "negative",
    labelKey: "sentiment_negative",
    color: "bg-danger-bg/10 text-danger dark:bg-danger-bg/10 dark:text-danger",
  },
];

export const languageTabs: Array<{
  code: SupportedLanguage;
  flag: string;
  nameKey: string;
}> = [
  { code: "en", flag: "🇬🇧", nameKey: "lang_english" },
  { code: "ar", flag: "🇸🇦", nameKey: "lang_arabic" },
  { code: "ru", flag: "🇷🇺", nameKey: "lang_russian" },
];

export const contentFieldMap: Record<SupportedLanguage, ContentFieldKey> = {
  en: "contentEn",
  ar: "contentAr",
  ru: "contentRu",
};

export function getVariants(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function countSpintax(content: string): number {
  const matches = content.match(/\{[^{}]+\|[^{}]+\}/g);
  return matches !== null ? matches.length : 0;
}

export function countVariables(content: string): number {
  const matches = content.match(/\{\{[a-z_]+\}\}/gi);
  return matches !== null
    ? new Set(matches.map((match) => match.toLowerCase())).size
    : 0;
}

export type TemplateBuilderFormData = {
  name: string;
  description: string;
  minRating: number;
  maxRating: number;
  targetSentiment: TargetSentiment;
  contentEn: string;
  contentAr: string;
  contentRu: string;
  isDefault: boolean;
};

// Let Zod infer the exact schema type so zodResolver keeps strong typing.
// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
export function createTemplateBuilderSchema(
  t: ReturnType<typeof useTranslations>,
) {
  return z
    .object({
      name: z
        .string()
        .trim()
        .min(1, t("name_required"))
        .max(100, t("name_too_long")),
      description: z.string().max(500, t("description_too_long")),
      minRating: z.number().int().min(1).max(5),
      maxRating: z.number().int().min(1).max(5),
      targetSentiment: z.enum(targetSentiments),
      contentEn: z.string(),
      contentAr: z.string(),
      contentRu: z.string(),
      isDefault: z.boolean(),
    })
    .superRefine((data, ctx) => {
      if (data.minRating > data.maxRating) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["minRating"],
          message: t("invalid_rating_range"),
        });
      }

      const contentEntries: Array<[ContentFieldKey, string]> = [
        ["contentEn", data.contentEn],
        ["contentAr", data.contentAr],
        ["contentRu", data.contentRu],
      ];

      let hasAnyContent = false;

      for (const [field, value] of contentEntries) {
        const variants = getVariants(value);

        if (variants.length > 0) {
          hasAnyContent = true;
        }

        if (variants.length > MAX_VARIANTS_PER_LANGUAGE) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [field],
            message: t("max_variants_per_language", {
              count: MAX_VARIANTS_PER_LANGUAGE,
            }),
          });
        }

        for (const variant of variants) {
          if (variant.length < MIN_VARIANT_LENGTH) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: [field],
              message: t("variant_min_length", {
                count: MIN_VARIANT_LENGTH,
              }),
            });
            break;
          }

          if (variant.length > MAX_VARIANT_LENGTH) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: [field],
              message: t("variant_max_length", {
                count: MAX_VARIANT_LENGTH,
              }),
            });
            break;
          }
        }
      }

      if (!hasAnyContent) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["contentEn"],
          message: t("content_required"),
        });
      }
    });
}

export const defaultFormData: TemplateBuilderFormData = {
  name: "",
  description: "",
  minRating: 1,
  maxRating: 5,
  targetSentiment: "all",
  contentEn: "",
  contentAr: "",
  contentRu: "",
  isDefault: false,
};

export function templateToForm(
  template: ReviewTemplate,
): TemplateBuilderFormData {
  const content = template.content as TemplateContent;

  return {
    name: template.name,
    description: template.description ?? "",
    minRating: template.minRating,
    maxRating: template.maxRating,
    targetSentiment: template.targetSentiment as TargetSentiment,
    contentEn: content.en?.join("\n") ?? "",
    contentAr: content.ar?.join("\n") ?? "",
    contentRu: content.ru?.join("\n") ?? "",
    isDefault: template.isDefault,
  };
}

export function formToContent(form: TemplateBuilderFormData): TemplateContent {
  const content: TemplateContent = {};

  const englishVariants = getVariants(form.contentEn);
  const arabicVariants = getVariants(form.contentAr);
  const russianVariants = getVariants(form.contentRu);

  if (englishVariants.length > 0) {
    content.en = englishVariants;
  }
  if (arabicVariants.length > 0) {
    content.ar = arabicVariants;
  }
  if (russianVariants.length > 0) {
    content.ru = russianVariants;
  }

  return content;
}

export function getInitialLanguage(
  template: ReviewTemplate | undefined,
  locale: string,
): SupportedLanguage {
  const preferredLanguage: SupportedLanguage = locale === "ar" ? "ar" : "en";

  if (template === undefined) {
    return preferredLanguage;
  }

  const content = template.content as TemplateContent;

  if (preferredLanguage === "ar" && (content.ar?.length ?? 0) > 0) {
    return "ar";
  }
  if ((content.en?.length ?? 0) > 0) {
    return "en";
  }
  if ((content.ar?.length ?? 0) > 0) {
    return "ar";
  }
  if ((content.ru?.length ?? 0) > 0) {
    return "ru";
  }

  return preferredLanguage;
}

export function getFirstErrorMessage(
  errors: FieldErrors<TemplateBuilderFormData>,
): string | undefined {
  const keys: Array<keyof TemplateBuilderFormData> = [
    "name",
    "description",
    "minRating",
    "contentEn",
    "contentAr",
    "contentRu",
  ];

  for (const key of keys) {
    const message = errors[key]?.message;
    if (typeof message === "string" && message.length > 0) {
      return message;
    }
  }

  return undefined;
}

export function assignTextareaRef(
  fieldRef: (element: HTMLTextAreaElement | null) => void,
  localRef: MutableRefObject<HTMLTextAreaElement | null>,
): (element: HTMLTextAreaElement | null) => void {
  return (element: HTMLTextAreaElement | null) => {
    fieldRef(element);
    localRef.current = element;
  };
}

export function getRawStringMessage(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}
