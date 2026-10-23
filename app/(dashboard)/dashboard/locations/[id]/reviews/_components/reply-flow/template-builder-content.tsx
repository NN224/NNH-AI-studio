"use client";

import React, { type MutableRefObject } from "react";
import { RefreshCw, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import type { UseFormRegisterReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  assignTextareaRef,
  getRawStringMessage,
  hasValue,
  languageTabs,
} from "./template-builder-schema";
import type { SupportedLanguage } from "@/lib/validations/review-templates";

interface TemplateBuilderContentProps {
  englishField: UseFormRegisterReturn<"contentEn">;
  arabicField: UseFormRegisterReturn<"contentAr">;
  russianField: UseFormRegisterReturn<"contentRu">;
  textareaEnRef: MutableRefObject<HTMLTextAreaElement | null>;
  textareaArRef: MutableRefObject<HTMLTextAreaElement | null>;
  textareaRuRef: MutableRefObject<HTMLTextAreaElement | null>;
  activeLanguage: SupportedLanguage;
  onLanguageChange: (language: SupportedLanguage) => void;
  currentContent: string;
  isOptimizing: boolean;
  onOptimize: () => void;
  contentErrorMessage?: string;
}

export function TemplateBuilderContent({
  activeLanguage,
  arabicField,
  contentErrorMessage,
  currentContent,
  englishField,
  isOptimizing,
  onLanguageChange,
  onOptimize,
  russianField,
  textareaArRef,
  textareaEnRef,
  textareaRuRef,
}: TemplateBuilderContentProps): React.JSX.Element {
  const t = useTranslations("review_templates");
  const contentPlaceholderEn = getRawStringMessage(
    t.raw("content_placeholder_en"),
    "Write your English template here...",
  );
  const contentPlaceholderAr = getRawStringMessage(
    t.raw("content_placeholder_ar"),
    "\u0627\u0643\u062a\u0628 \u0642\u0627\u0644\u0628\u0643 \u0628\u0627\u0644\u0639\u0631\u0628\u064a\u0629 \u0647\u0646\u0627...",
  );
  const contentPlaceholderRu = getRawStringMessage(
    t.raw("content_placeholder_ru"),
    "\u041d\u0430\u043f\u0438\u0448\u0438\u0442\u0435 \u0432\u0430\u0448 \u0448\u0430\u0431\u043b\u043e\u043d \u043d\u0430 \u0440\u0443\u0441\u0441\u043a\u043e\u043c...",
  );
  const spintaxHint = getRawStringMessage(
    t.raw("spintax_hint"),
    "Use {opt1|opt2|opt3} for random variations. Each line = one variant.",
  );

  return (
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
                        onClick={onOptimize}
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
                  onLanguageChange(value as SupportedLanguage)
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

  );
}
