"use client";

import { useTranslations } from "next-intl";
import type { UseFormReturn } from "react-hook-form";
import { BookOpen } from "lucide-react";
import { BRAND_DNA_LIMITS } from "@/lib/brand-dna/limits";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TagInput } from "./tag-input";
import type { FormValues } from "./types";

interface BusinessTabProps {
  form: UseFormReturn<FormValues>;
}

export function BusinessTab({ form }: BusinessTabProps): React.JSX.Element {
  const t = useTranslations("brandDna");

  const businessTypeValue = form.watch("businessType") ?? "";
  const refundPolicyValue = form.watch("refundPolicy") ?? "";
  const bookingPolicyValue = form.watch("bookingPolicy") ?? "";
  const knowledgeBaseValue = form.watch("knowledgeBase") ?? "";

  const phoneAiNote = t.has("contact_phone_note")
    ? t("contact_phone_note")
    : t.has("support_phone_desc")
      ? t("support_phone_desc")
      : "For AI use only; shared with customers when needed, never published on Google.";

  const emailAiNote = t.has("contact_email_note")
    ? t("contact_email_note")
    : "For AI use only; never published directly on Google.";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BookOpen className="size-5 text-info" />
          <span>{t("business_context")}</span>
        </CardTitle>
        <CardDescription>{t("business_context_desc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Business Type */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="brand-dna-business-type">
              {t("business_type")} <span className="text-destructive">*</span>
            </Label>
            <span className="text-xs text-muted-foreground tabular-nums">
              {businessTypeValue.length} / {BRAND_DNA_LIMITS.businessType}
            </span>
          </div>
          <Input
            id="brand-dna-business-type"
            placeholder={t("business_type_placeholder")}
            maxLength={BRAND_DNA_LIMITS.businessType}
            {...form.register("businessType")}
          />
          {form.formState.errors.businessType && (
            <p className="text-xs text-destructive">
              {form.formState.errors.businessType.message}
            </p>
          )}
        </div>

        {/* Key Services Tags */}
        <div className="space-y-2">
          <Label>{t("key_services")}</Label>
          <TagInput
            value={form.watch("keyServices") ?? []}
            onChange={(tags) =>
              form.setValue("keyServices", tags, { shouldDirty: true })
            }
            placeholder={t("add_service_placeholder")}
            maxCount={BRAND_DNA_LIMITS.keyServices.maxItems}
            maxLength={BRAND_DNA_LIMITS.keyServices.maxItemLength}
            badgeVariant="secondary"
          />
        </div>

        {/* Contact Info - Clarified as AI-only */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="brand-dna-contact-phone">
              {t("support_phone")}
            </Label>
            <Input
              id="brand-dna-contact-phone"
              placeholder={t("support_phone_placeholder")}
              maxLength={BRAND_DNA_LIMITS.contactPhone}
              {...form.register("contactPhone")}
            />
            <p className="text-xs text-muted-foreground">{phoneAiNote}</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="brand-dna-contact-email">
              {t("support_email")}
            </Label>
            <Input
              id="brand-dna-contact-email"
              type="email"
              placeholder={t("support_email_placeholder")}
              maxLength={BRAND_DNA_LIMITS.contactEmail}
              {...form.register("contactEmail")}
            />
            <p className="text-xs text-muted-foreground">{emailAiNote}</p>
          </div>
        </div>

        {/* Policies */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="brand-dna-refund-policy">
                {t("refund_policy")}
              </Label>
              <span className="text-xs text-muted-foreground tabular-nums">
                {refundPolicyValue.length} / {BRAND_DNA_LIMITS.refundPolicy}
              </span>
            </div>
            <Textarea
              id="brand-dna-refund-policy"
              placeholder={t("refund_policy_placeholder")}
              rows={2}
              maxLength={BRAND_DNA_LIMITS.refundPolicy}
              {...form.register("refundPolicy")}
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="brand-dna-booking-policy">
                {t("booking_policy")}
              </Label>
              <span className="text-xs text-muted-foreground tabular-nums">
                {bookingPolicyValue.length} / {BRAND_DNA_LIMITS.bookingPolicy}
              </span>
            </div>
            <Textarea
              id="brand-dna-booking-policy"
              placeholder={t("booking_policy_placeholder")}
              rows={2}
              maxLength={BRAND_DNA_LIMITS.bookingPolicy}
              {...form.register("bookingPolicy")}
            />
          </div>
        </div>

        {/* Extended Knowledge Base */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="brand-dna-knowledge-base">
              {t("extended_knowledge")}
            </Label>
            <span className="text-xs text-muted-foreground tabular-nums">
              {knowledgeBaseValue.length} / {BRAND_DNA_LIMITS.knowledgeBase}
            </span>
          </div>
          <Textarea
            id="brand-dna-knowledge-base"
            placeholder={t("extended_knowledge_placeholder")}
            rows={5}
            maxLength={BRAND_DNA_LIMITS.knowledgeBase}
            {...form.register("knowledgeBase")}
          />
          <p className="text-xs text-muted-foreground">
            {t("extended_knowledge_desc")}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
