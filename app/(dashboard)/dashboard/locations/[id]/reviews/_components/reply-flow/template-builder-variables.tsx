"use client";

import React from "react";
import {
  Building2,
  Clock,
  MessageSquare,
  Plus,
  Star,
  User,
  UserCircle,
  Variable,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { TEMPLATE_VARIABLES } from "@/lib/utils/template-variables";

interface TemplateBuilderVariablesPanelProps {
  insertVariable: (variable: string) => void;
}

export function TemplateBuilderVariablesPanel({
  insertVariable,
}: TemplateBuilderVariablesPanelProps): React.JSX.Element {
  const t = useTranslations("review_templates");
  const locale = useLocale();

const variableIcons: Record<string, React.ReactNode> = {
  "{{reviewer_name}}": <User className="h-3 w-3" />,
  "{{first_name}}": <UserCircle className="h-3 w-3" />,
  "{{business_name}}": <Building2 className="h-3 w-3" />,
  "{{rating}}": <Star className="h-3 w-3" />,
  "{{stars}}": <Star className="h-3 w-3" />,
  "{{review_snippet}}": <MessageSquare className="h-3 w-3" />,
  "{{time_greeting}}": <Clock className="h-3 w-3" />,
};

  return (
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


  );
}
