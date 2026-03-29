"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useForm, type FieldErrors, type Resolver } from "react-hook-form";
import {
  Sparkles,
  Eye,
  Star,
  ArrowLeft,
  Save,
  Plus,
  RefreshCw,
  Check,
  AlertCircle,
  Info,
  Braces,
  Variable,
  User,
  Building2,
  MessageSquare,
  Clock,
  UserCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useTranslations, useLocale } from "next-intl";
import { useServerAction } from "@/hooks/use-server-action";
import { optimizeTemplateAction } from "@/app/actions/optimize-template";
import {
  createReviewTemplateAction,
  updateReviewTemplateAction,
} from "@/app/actions/review-templates";
import { TEMPLATE_VARIABLES } from "@/lib/utils/template-variables";
import { extractReviewSnippet } from "@/lib/utils/template-resolver";
import { LiveMobilePreview } from "./live-mobile-preview";
import type { ReviewTemplate, TemplateContent } from "@/lib/db/schema";
import {
  targetSentiments,
  type TargetSentiment,
  type SupportedLanguage,
} from "@/lib/validations/review-templates";

interface TemplateBuilderProps {
  template?: ReviewTemplate;
  locationId?: string;
  onSave: (template: ReviewTemplate) => void;
  onCancel: () => void;
}

type ContentFieldKey = "contentEn" | "contentAr" | "contentRu";

const hasValue = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== "";

const MIN_VARIANT_LENGTH = 10;
const MAX_VARIANT_LENGTH = 2000;
const MAX_VARIANTS_PER_LANGUAGE = 20;

const sentimentOptions: Array<{
  value: TargetSentiment;
  labelKey: string;
  color: string;
}> = [
  {
    value: "all",
    labelKey: "sentiment_all",
    color: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  },
  {
    value: "positive",
    labelKey: "sentiment_positive",
    color: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
  },
  {
    value: "neutral",
    labelKey: "sentiment_neutral",
    color:
      "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
  },
  {
    value: "negative",
    labelKey: "sentiment_negative",
    color: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
  },
];

const languageTabs: Array<{
  code: SupportedLanguage;
  flag: string;
  nameKey: string;
}> = [
  { code: "en", flag: "🇬🇧", nameKey: "lang_english" },
  { code: "ar", flag: "🇸🇦", nameKey: "lang_arabic" },
  { code: "ru", flag: "🇷🇺", nameKey: "lang_russian" },
];

const variableIcons: Record<string, React.ReactNode> = {
  "{{reviewer_name}}": <User className="h-3 w-3" />,
  "{{first_name}}": <UserCircle className="h-3 w-3" />,
  "{{business_name}}": <Building2 className="h-3 w-3" />,
  "{{rating}}": <Star className="h-3 w-3" />,
  "{{stars}}": <Star className="h-3 w-3" />,
  "{{review_snippet}}": <MessageSquare className="h-3 w-3" />,
  "{{time_greeting}}": <Clock className="h-3 w-3" />,
};

const contentFieldMap: Record<SupportedLanguage, ContentFieldKey> = {
  en: "contentEn",
  ar: "contentAr",
  ru: "contentRu",
};

function getVariants(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function countSpintax(content: string): number {
  const matches = content.match(/\{[^{}]+\|[^{}]+\}/g);
  return matches !== null ? matches.length : 0;
}

function countVariables(content: string): number {
  const matches = content.match(/\{\{[a-z_]+\}\}/gi);
  return matches !== null
    ? new Set(matches.map((match) => match.toLowerCase())).size
    : 0;
}

type TemplateBuilderFormData = {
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
function createTemplateBuilderSchema(t: ReturnType<typeof useTranslations>) {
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

const defaultFormData: TemplateBuilderFormData = {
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

function templateToForm(template: ReviewTemplate): TemplateBuilderFormData {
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

function formToContent(form: TemplateBuilderFormData): TemplateContent {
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

function getInitialLanguage(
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

function getFirstErrorMessage(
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

function assignTextareaRef(
  fieldRef: (element: HTMLTextAreaElement | null) => void,
  localRef: React.MutableRefObject<HTMLTextAreaElement | null>,
): (element: HTMLTextAreaElement | null) => void {
  return (element: HTMLTextAreaElement | null) => {
    fieldRef(element);
    localRef.current = element;
  };
}

function getRawStringMessage(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

export function TemplateBuilder({
  template,
  locationId,
  onSave,
  onCancel,
}: TemplateBuilderProps): React.JSX.Element {
  const t = useTranslations("review_templates");
  const locale = useLocale();
  const isEditing = template !== undefined;
  const templateBuilderSchema = useMemo(
    () => createTemplateBuilderSchema(t),
    [t],
  );

  const textareaEnRef = useRef<HTMLTextAreaElement>(null);
  const textareaArRef = useRef<HTMLTextAreaElement>(null);
  const textareaRuRef = useRef<HTMLTextAreaElement>(null);

  const initialValues = useMemo<TemplateBuilderFormData>(
    () =>
      template !== undefined
        ? templateToForm(template)
        : { ...defaultFormData },
    [template],
  );

  const [activeLanguage, setActiveLanguage] = useState<SupportedLanguage>(
    getInitialLanguage(template, locale),
  );
  const [previewRefresh, setPreviewRefresh] = useState(0);

  const form = useForm<TemplateBuilderFormData>({
    resolver: zodResolver(
      templateBuilderSchema,
    ) as Resolver<TemplateBuilderFormData>,
    defaultValues: initialValues,
    mode: "onChange",
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    getValues,
    trigger,
    formState: { errors },
  } = form;

  useEffect(() => {
    reset(initialValues);
    setActiveLanguage(getInitialLanguage(template, locale));
  }, [initialValues, locale, reset, template]);

  const currentContentKey = contentFieldMap[activeLanguage];
  const watchedValues = watch();
  const currentContent = watch(currentContentKey) ?? "";
  const previewTemplateContent = useMemo(
    () =>
      formToContent({
        ...defaultFormData,
        ...watchedValues,
      }),
    [watchedValues],
  );

  const sampleReviewer = t("sample_reviewer");
  const sampleBusiness = t("sample_business");
  const sampleReview = t("sample_review_detail");
  const contentPlaceholderEn = getRawStringMessage(
    t.raw("content_placeholder_en"),
    "Write your English template here...",
  );
  const contentPlaceholderAr = getRawStringMessage(
    t.raw("content_placeholder_ar"),
    "اكتب قالبك بالعربية هنا...",
  );
  const contentPlaceholderRu = getRawStringMessage(
    t.raw("content_placeholder_ru"),
    "Напишите ваш шаблон на русском...",
  );
  const spintaxHint = getRawStringMessage(
    t.raw("spintax_hint"),
    "Use {opt1|opt2|opt3} for random variations. Each line = one variant.",
  );
  const previewReviewerName = hasValue(sampleReviewer)
    ? sampleReviewer
    : "John Doe";
  const previewBusinessName = hasValue(sampleBusiness)
    ? sampleBusiness
    : "Your Business";
  const previewReviewText = hasValue(sampleReview)
    ? sampleReview
    : "Loved the atmosphere and the friendly team. Everything felt thoughtful and fast.";

  const contentErrorMessage =
    errors[currentContentKey]?.message ??
    errors.contentEn?.message ??
    errors.contentAr?.message ??
    errors.contentRu?.message;

  const spintaxCount = countSpintax(currentContent);
  const variableCount = countVariables(currentContent);
  const variantCount = getVariants(currentContent).length;

  const { execute: executeCreate, isPending: isCreating } = useServerAction(
    createReviewTemplateAction,
    {
      showSuccessToast: false,
      showErrorToast: false,
      onSuccess: (data) => {
        if (data.template !== undefined) {
          toast.success(t("template_created"));
          onSave(data.template);
        }
      },
      onError: () => {
        toast.error(t("save_failed"));
      },
    },
  );

  const { execute: executeUpdate, isPending: isUpdating } = useServerAction(
    updateReviewTemplateAction,
    {
      showSuccessToast: false,
      showErrorToast: false,
      onSuccess: (data) => {
        if (data.template !== undefined) {
          toast.success(t("template_updated"));
          onSave(data.template);
        }
      },
      onError: () => {
        toast.error(t("save_failed"));
      },
    },
  );

  const { execute: executeOptimize, isPending: isOptimizing } = useServerAction(
    optimizeTemplateAction,
    {
      showSuccessToast: false,
      showErrorToast: false,
      onSuccess: (data) => {
        if (data.optimizedContent !== undefined) {
          setValue(currentContentKey, data.optimizedContent, {
            shouldDirty: true,
            shouldValidate: true,
          });
          toast.success(t("ai_optimized"));
        }
      },
      onError: () => {
        toast.error(t("optimize_failed"));
      },
    },
  );

  const isSaving = isCreating || isUpdating;

  const insertVariable = useCallback(
    (variable: string): void => {
      const contentKey = contentFieldMap[activeLanguage];
      const textarea =
        activeLanguage === "en"
          ? textareaEnRef.current
          : activeLanguage === "ar"
            ? textareaArRef.current
            : textareaRuRef.current;
      const currentValue = getValues(contentKey) ?? "";

      if (textarea !== null) {
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const nextValue =
          currentValue.slice(0, start) + variable + currentValue.slice(end);

        setValue(contentKey, nextValue, {
          shouldDirty: true,
          shouldValidate: true,
        });

        setTimeout(() => {
          textarea.focus();
          textarea.setSelectionRange(
            start + variable.length,
            start + variable.length,
          );
        }, 0);
      } else {
        setValue(contentKey, `${currentValue}${variable}`, {
          shouldDirty: true,
          shouldValidate: true,
        });
      }

      void trigger(contentKey);
    },
    [activeLanguage, getValues, setValue, trigger],
  );

  const handleOptimize = async (): Promise<void> => {
    if (!hasValue(currentContent)) {
      toast.error(t("content_required"));
      return;
    }

    if (
      getVariants(currentContent).some(
        (variant) => variant.length < MIN_VARIANT_LENGTH,
      )
    ) {
      toast.error(t("variant_min_length", { count: MIN_VARIANT_LENGTH }));
      return;
    }

    await executeOptimize({
      templateId: template?.id,
      locationId,
      content: currentContent,
      language: activeLanguage,
      sentiment: getValues("targetSentiment"),
    });
  };

  const onSubmit = async (data: TemplateBuilderFormData): Promise<void> => {
    const content = formToContent(data);

    if (isEditing && template !== undefined) {
      await executeUpdate({
        templateId: template.id,
        name: data.name,
        description: hasValue(data.description) ? data.description : undefined,
        minRating: data.minRating,
        maxRating: data.maxRating,
        targetSentiment: data.targetSentiment,
        content,
        isDefault: data.isDefault,
      });
      return;
    }

    await executeCreate({
      locationId,
      name: data.name,
      description: hasValue(data.description) ? data.description : undefined,
      minRating: data.minRating,
      maxRating: data.maxRating,
      targetSentiment: data.targetSentiment,
      content,
      isDefault: data.isDefault,
    });
  };

  const onInvalid = (
    formErrors: FieldErrors<TemplateBuilderFormData>,
  ): void => {
    const errorMessage = getFirstErrorMessage(formErrors);

    if (errorMessage !== undefined) {
      toast.error(errorMessage);
    }
  };

  const englishField = register("contentEn");
  const arabicField = register("contentAr");
  const russianField = register("contentRu");

  return (
    <form
      className="flex h-full flex-col"
      noValidate
      onSubmit={(event) => {
        void handleSubmit(onSubmit, onInvalid)(event);
      }}
    >
      <div className="flex items-center justify-between border-b px-6 py-4">
        <div className="flex items-center gap-4">
          <Button onClick={onCancel} size="icon" type="button" variant="ghost">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h2 className="text-lg font-semibold">
              {isEditing ? t("edit_template") : t("create_template")}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t("visual_builder_desc")}
            </p>
          </div>
        </div>

        <Button className="gap-2" disabled={isSaving} type="submit">
          {isSaving ? (
            <RefreshCw className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {t("save_template")}
        </Button>
      </div>

      <div className="grid flex-1 grid-cols-1 gap-0 overflow-hidden lg:grid-cols-2">
        <ScrollArea className="border-r">
          <div className="space-y-6 p-6">
            <div className="space-y-2">
              <Label className="text-sm font-medium" htmlFor="name">
                {t("template_name")}
              </Label>
              <Input
                id="name"
                maxLength={100}
                placeholder={t("template_name_placeholder")}
                {...register("name")}
              />
              {typeof errors.name?.message === "string" && (
                <p className="text-xs text-destructive">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium" htmlFor="description">
                {t("description")}
              </Label>
              <Input
                id="description"
                maxLength={500}
                placeholder={t("description_placeholder")}
                {...register("description")}
              />
              {typeof errors.description?.message === "string" && (
                <p className="text-xs text-destructive">
                  {errors.description.message}
                </p>
              )}
            </div>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-medium">
                  <Braces className="h-4 w-4 text-blue-500" />
                  {t("routing_conditions")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm">{t("target_sentiment")}</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {sentimentOptions.map((option) => (
                      <button
                        key={option.value}
                        className={cn(
                          "flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm transition-all",
                          watchedValues.targetSentiment === option.value
                            ? cn(
                                option.color,
                                "border-primary ring-2 ring-primary/20",
                              )
                            : "border-border hover:bg-muted",
                        )}
                        onClick={() =>
                          setValue("targetSentiment", option.value, {
                            shouldDirty: true,
                            shouldValidate: true,
                          })
                        }
                        type="button"
                      >
                        {watchedValues.targetSentiment === option.value && (
                          <Check className="h-3 w-3" />
                        )}
                        {t(option.labelKey)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">{t("rating_range")}</Label>
                    <Badge className="gap-1" variant="outline">
                      <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                      {watchedValues.minRating === watchedValues.maxRating
                        ? `${watchedValues.minRating}`
                        : `${watchedValues.minRating} - ${watchedValues.maxRating}`}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="w-4 text-sm text-muted-foreground">1</span>
                    <Slider
                      className="flex-1"
                      max={5}
                      min={1}
                      onValueChange={([min, max]) => {
                        setValue("minRating", min, {
                          shouldDirty: true,
                          shouldValidate: true,
                        });
                        setValue("maxRating", max, {
                          shouldDirty: true,
                          shouldValidate: true,
                        });
                      }}
                      step={1}
                      value={[watchedValues.minRating, watchedValues.maxRating]}
                    />
                    <span className="w-4 text-sm text-muted-foreground">5</span>
                  </div>

                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{"⭐".repeat(watchedValues.minRating)}</span>
                    {watchedValues.minRating !== watchedValues.maxRating && (
                      <span>{"⭐".repeat(watchedValues.maxRating)}</span>
                    )}
                  </div>

                  {typeof errors.minRating?.message === "string" && (
                    <p className="text-xs text-destructive">
                      {errors.minRating.message}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">
                  {t("template_content")}
                </Label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        className="gap-2"
                        disabled={isOptimizing || !hasValue(currentContent)}
                        onClick={() => {
                          void handleOptimize();
                        }}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        {isOptimizing ? (
                          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5 text-purple-500" />
                        )}
                        {t("optimize_with_ai")}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="top">
                      <p className="text-xs">{t("ai_optimize_hint")}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>

              <Tabs
                onValueChange={(value) =>
                  setActiveLanguage(value as SupportedLanguage)
                }
                value={activeLanguage}
              >
                <TabsList className="grid w-full grid-cols-3">
                  {languageTabs.map((language) => (
                    <TabsTrigger
                      key={language.code}
                      className="gap-1.5 text-xs"
                      value={language.code}
                    >
                      <span>{language.flag}</span>
                      {t(language.nameKey)}
                    </TabsTrigger>
                  ))}
                </TabsList>

                <TabsContent className="mt-3" value="en">
                  <Textarea
                    {...englishField}
                    className="min-h-[200px] font-mono text-sm"
                    dir="ltr"
                    maxLength={4096}
                    placeholder={contentPlaceholderEn}
                    ref={assignTextareaRef(englishField.ref, textareaEnRef)}
                  />
                </TabsContent>

                <TabsContent className="mt-3" value="ar">
                  <Textarea
                    {...arabicField}
                    className="min-h-[200px] font-mono text-sm"
                    dir="rtl"
                    maxLength={4096}
                    placeholder={contentPlaceholderAr}
                    ref={assignTextareaRef(arabicField.ref, textareaArRef)}
                  />
                </TabsContent>

                <TabsContent className="mt-3" value="ru">
                  <Textarea
                    {...russianField}
                    className="min-h-[200px] font-mono text-sm"
                    dir="ltr"
                    maxLength={4096}
                    placeholder={contentPlaceholderRu}
                    ref={assignTextareaRef(russianField.ref, textareaRuRef)}
                  />
                </TabsContent>
              </Tabs>

              <p className="text-xs text-muted-foreground">{spintaxHint}</p>

              {typeof contentErrorMessage === "string" && (
                <p className="text-xs text-destructive">
                  {contentErrorMessage}
                </p>
              )}
            </div>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-medium">
                  <Variable className="h-4 w-4 text-green-500" />
                  {t("available_variables")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {TEMPLATE_VARIABLES.map((variable) => (
                    <TooltipProvider key={variable.key}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            className="h-8 gap-1.5 text-xs font-mono"
                            onClick={() => {
                              insertVariable(variable.key);
                            }}
                            size="sm"
                            type="button"
                            variant="outline"
                          >
                            {variableIcons[variable.key] ?? (
                              <Plus className="h-3 w-3" />
                            )}
                            {variable.key.replace(/\{\{|\}\}/g, "")}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs" side="top">
                          <p className="font-medium">
                            {locale === "ar"
                              ? variable.labelAr
                              : variable.label}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {locale === "ar"
                              ? variable.descriptionAr
                              : variable.description}
                          </p>
                          <p className="mt-1 text-xs">
                            {t("variable_example_label")}:{" "}
                            <span className="font-mono">
                              {locale === "ar"
                                ? variable.exampleAr
                                : variable.example}
                            </span>
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {t("variables_hint")}
                </p>
              </CardContent>
            </Card>

            <div className="flex items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <Label className="text-sm font-medium">
                  {t("set_as_default")}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {t("default_hint")}
                </p>
              </div>
              <Switch
                checked={watchedValues.isDefault}
                onCheckedChange={(checked) =>
                  setValue("isDefault", checked, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              />
            </div>
          </div>
        </ScrollArea>

        <div className="flex flex-col bg-muted/30">
          <div className="border-b px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-blue-500" />
                <span className="font-medium">{t("live_preview")}</span>
              </div>
              <Button
                className="gap-1.5"
                onClick={() => setPreviewRefresh((current) => current + 1)}
                size="sm"
                type="button"
                variant="ghost"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {t("refresh_preview")}
              </Button>
            </div>
          </div>

          <ScrollArea className="flex-1">
            <div className="space-y-6 p-6">
              <div className="flex flex-wrap gap-2">
                {spintaxCount > 0 && (
                  <Badge className="gap-1" variant="secondary">
                    <Braces className="h-3 w-3" />
                    {t("spintax_detected", { count: spintaxCount })}
                  </Badge>
                )}
                {variableCount > 0 && (
                  <Badge className="gap-1" variant="secondary">
                    <Variable className="h-3 w-3" />
                    {t("variables_detected", { count: variableCount })}
                  </Badge>
                )}
                {variantCount > 1 && (
                  <Badge variant="secondary">
                    {t("variants_detected", { count: variantCount })}
                  </Badge>
                )}
              </div>

              <LiveMobilePreview
                businessName={previewBusinessName}
                content={previewTemplateContent}
                emptyState={t("preview_empty_state")}
                headerLabel={t("mobile_preview_heading")}
                language={activeLanguage}
                ownerLabel={t("business_owner_label")}
                ownerReplyLabel={t("owner_reply_label")}
                rating={5}
                refreshToken={previewRefresh}
                replyTimeLabel={t("sample_reply_time")}
                reviewText={previewReviewText}
                reviewTimeLabel={t("sample_review_time")}
                reviewerName={previewReviewerName}
              />

              <div className="flex items-start gap-2 text-xs text-muted-foreground">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <p>{t("preview_note")}</p>
              </div>

              <Card className="bg-muted/50">
                <CardContent className="pt-4">
                  <h4 className="mb-2 text-xs font-medium text-muted-foreground">
                    {t("routing_summary_title")}
                  </h4>

                  <div className="space-y-1.5 text-sm">
                    <div className="flex items-center gap-2">
                      <Star className="h-3.5 w-3.5 text-yellow-500" />
                      <span>
                        {watchedValues.minRating === watchedValues.maxRating
                          ? t("routing_exact_stars", {
                              count: watchedValues.minRating,
                            })
                          : t("routing_range_stars", {
                              min: watchedValues.minRating,
                              max: watchedValues.maxRating,
                            })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          watchedValues.targetSentiment === "positive" &&
                            "text-green-600",
                          watchedValues.targetSentiment === "neutral" &&
                            "text-yellow-600",
                          watchedValues.targetSentiment === "negative" &&
                            "text-red-600",
                          watchedValues.targetSentiment === "all" &&
                            "text-gray-600",
                        )}
                      >
                        {t(
                          `routing_sentiment_${watchedValues.targetSentiment}`,
                        )}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Info className="h-3.5 w-3.5" />
                      <span>{extractReviewSnippet(previewReviewText, 50)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </ScrollArea>
        </div>
      </div>
    </form>
  );
}
