"use client";

import { useTranslations } from "next-intl";
import type { UseFormReturn } from "react-hook-form";
import { Shield } from "lucide-react";
import { BRAND_DNA_LIMITS } from "@/lib/brand-dna/limits";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { TagInput } from "./tag-input";
import type { FormValues } from "./types";

interface GuardrailsTabProps {
  form: UseFormReturn<FormValues>;
}

export function GuardrailsTab({ form }: GuardrailsTabProps): React.JSX.Element {
  const t = useTranslations("brandDna");

  return (
    <Card className="border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="size-5 text-destructive" />
          <span>{t("guardrails_title")}</span>
        </CardTitle>
        <CardDescription>{t("guardrails_desc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Negative Constraints */}
        <div className="space-y-2">
          <Label className="text-destructive font-medium">
            {t("never_mention")}
          </Label>
          <p className="text-sm text-muted-foreground mb-2">
            {t("never_mention_desc")}
          </p>
          <TagInput
            value={form.watch("neverMention") ?? []}
            onChange={(tags) =>
              form.setValue("neverMention", tags, { shouldDirty: true })
            }
            placeholder={t("never_mention_placeholder")}
            maxCount={BRAND_DNA_LIMITS.neverMention.maxItems}
            maxLength={BRAND_DNA_LIMITS.neverMention.maxItemLength}
            badgeVariant="destructive"
          />
        </div>

        <div className="flex items-center justify-between rounded-lg border border-border p-4 bg-muted/30">
          <div className="space-y-0.5">
            <Label className="text-base">{t("allow_discount")}</Label>
            <p className="text-sm text-muted-foreground">
              {t("allow_discount_desc")}
            </p>
          </div>
          <Switch
            checked={form.watch("allowDiscountOffers")}
            onCheckedChange={(val) =>
              form.setValue("allowDiscountOffers", val, { shouldDirty: true })
            }
          />
        </div>
      </CardContent>
    </Card>
  );
}
