"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, RefreshCw, Save } from "lucide-react";
import { toast } from "sonner";
import { useLocale, useTranslations } from "next-intl";
import { useForm, type FieldErrors, type Resolver } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { TemplateBuilderContent } from "./template-builder-content";
import {
  TemplateBuilderDefaultSwitch,
  TemplateBuilderRoutingConditions,
} from "./template-builder-routing";
import { TemplateBuilderPreview } from "./template-builder-preview";
import { TemplateBuilderVariablesPanel } from "./template-builder-variables";
import { useTemplateBuilderActions } from "./template-builder-actions";
import {
  contentFieldMap,
  createTemplateBuilderSchema,
  defaultFormData,
  formToContent,
  getFirstErrorMessage,
  getInitialLanguage,
  getVariants,
  hasValue,
  MIN_VARIANT_LENGTH,
  templateToForm,
  type TemplateBuilderFormData,
} from "./template-builder-schema";
import type { ReviewTemplate } from "@/lib/db/schema";
import type { SupportedLanguage } from "@/lib/validations/review-templates";

interface TemplateBuilderProps {
  template?: ReviewTemplate;
  locationId?: string;
  onSave: (template: ReviewTemplate) => void;
  onCancel: () => void;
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

  const {
    executeCreate,
    executeUpdate,
    executeOptimize,
    isCreating,
    isUpdating,
    isOptimizing,
  } = useTemplateBuilderActions({
    onSave,
    getContentKey: () => contentFieldMap[activeLanguage],
    setValue,
  });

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
          <Button
            onClick={onCancel}
            size="icon"
            type="button"
            variant="ghost"
            aria-label={t("cancel")}
          >
            <ArrowLeft className="h-5 w-5 rtl:rotate-180" />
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
        <ScrollArea className="border-e">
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

            <TemplateBuilderRoutingConditions
              minRatingError={errors.minRating?.message}
              setValue={setValue}
              watchedValues={watchedValues}
            />

            <TemplateBuilderContent
              activeLanguage={activeLanguage}
              arabicField={arabicField}
              contentErrorMessage={contentErrorMessage}
              currentContent={currentContent}
              englishField={englishField}
              isOptimizing={isOptimizing}
              onLanguageChange={setActiveLanguage}
              onOptimize={() => {
                void handleOptimize();
              }}
              russianField={russianField}
              textareaArRef={textareaArRef}
              textareaEnRef={textareaEnRef}
              textareaRuRef={textareaRuRef}
            />

            <TemplateBuilderVariablesPanel insertVariable={insertVariable} />

            <TemplateBuilderDefaultSwitch
              setValue={setValue}
              watchedValues={watchedValues}
            />
          </div>
        </ScrollArea>

        <TemplateBuilderPreview
          activeLanguage={activeLanguage}
          currentContent={currentContent}
          onRefresh={() => setPreviewRefresh((current) => current + 1)}
          previewBusinessName={previewBusinessName}
          previewContent={previewTemplateContent}
          previewRefresh={previewRefresh}
          previewReviewerName={previewReviewerName}
          previewReviewText={previewReviewText}
          watchedValues={watchedValues}
        />
      </div>
    </form>
  );
}
