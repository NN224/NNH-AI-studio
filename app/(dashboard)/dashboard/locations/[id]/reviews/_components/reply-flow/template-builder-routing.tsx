"use client";

import React from "react";
import { Braces, Check, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import type { UseFormSetValue } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { sentimentOptions } from "./template-builder-schema";
import type { TemplateBuilderFormData } from "./template-builder-schema";

interface TemplateBuilderRoutingConditionsProps {
  watchedValues: TemplateBuilderFormData;
  setValue: UseFormSetValue<TemplateBuilderFormData>;
  minRatingError?: string;
}

export function TemplateBuilderRoutingConditions({
  minRatingError,
  setValue,
  watchedValues,
}: TemplateBuilderRoutingConditionsProps): React.JSX.Element {
  const t = useTranslations("review_templates");

  return (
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
                      <Button
                        key={option.value}
                        variant="outline"
                        size="sm"
                        aria-pressed={
                          watchedValues.targetSentiment === option.value
                        }
                        className="rounded-md"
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
                      </Button>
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

                  {typeof minRatingError === "string" && (
                    <p className="text-xs text-destructive">
                      {minRatingError}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

  );
}

interface TemplateBuilderDefaultSwitchProps {
  watchedValues: TemplateBuilderFormData;
  setValue: UseFormSetValue<TemplateBuilderFormData>;
}

export function TemplateBuilderDefaultSwitch({
  setValue,
  watchedValues,
}: TemplateBuilderDefaultSwitchProps): React.JSX.Element {
  const t = useTranslations("review_templates");

  return (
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
  );
}
