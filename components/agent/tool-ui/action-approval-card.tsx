"use client";

import Image from "next/image";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { CheckCircle2, Loader2, ShieldCheck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface ActionApprovalCardProps {
  title: string;
  description: string;
  actionName: string;
  confirmationData: Record<string, unknown>;
  preview?: unknown;
  onApprove?: (
    actionName: string,
    confirmationData: Record<string, unknown>,
  ) => Promise<void>;
}

const PREVIEW_FIELD_LABEL_KEYS: Record<string, string> = {
  title: "preview_field_title",
  description: "preview_field_description",
  priority: "preview_field_priority",
  resolution: "preview_field_resolution",
  field: "preview_field_field",
  value: "preview_field_value",
  phone: "preview_field_phone",
  websiteUrl: "preview_field_website",
  descriptionText: "preview_field_description",
  primaryCategory: "preview_field_primary_category",
  additionalCategories: "preview_field_additional_categories",
  regularHours: "preview_field_regular_hours",
  summary: "preview_field_summary",
  imageUrl: "preview_field_image_url",
  callToAction: "preview_field_call_to_action",
  emailEnabled: "preview_field_email_enabled",
  pushEnabled: "preview_field_push_enabled",
  dailyDigest: "preview_field_daily_digest",
  digestTime: "preview_field_digest_time",
  negativeReviewAlerts: "preview_field_negative_review_alerts",
  weeklyReport: "preview_field_weekly_report",
  enabled: "preview_field_enabled",
  scope: "preview_field_scope",
  unreadCount: "preview_field_unread_count",
  preferenceKey: "preview_field_preference_key",
  preferenceValue: "preview_field_preference_value",
  category: "preview_field_category",
  keyword: "preview_field_keyword",
  question: "preview_field_question",
  answer: "preview_field_answer",
  recipients: "preview_field_recipients",
  frequency: "preview_field_frequency",
  voiceTone: "preview_field_voice_tone",
  languageStyle: "preview_field_language_style",
  useEmojis: "preview_field_use_emojis",
  signature: "preview_field_signature",
  businessType: "preview_field_business_type",
  keyServices: "preview_field_key_services",
  contactPhone: "preview_field_contact_phone",
  contactEmail: "preview_field_contact_email",
  refundPolicy: "preview_field_refund_policy",
  bookingPolicy: "preview_field_booking_policy",
  neverMention: "preview_field_never_mention",
  allowDiscountOffers: "preview_field_allow_discount_offers",
  knowledgeBase: "preview_field_knowledge_base",
  attributesCount: "preview_field_attributes_count",
  attributes: "preview_field_attributes",
  gridSize: "preview_field_grid_size",
  radiusKm: "preview_field_radius_km",
  centerLat: "preview_field_center_lat",
  centerLng: "preview_field_center_lng",
  checkFrequency: "preview_field_check_frequency",
};

const VALUE_LABEL_KEYS: Record<string, string> = {
  positive_only: "preview_value_scope_positive_only",
  negative_only: "preview_value_scope_negative_only",
  all: "preview_value_scope_all",
  weekly: "preview_value_frequency_weekly",
  biweekly: "preview_value_frequency_biweekly",
  monthly: "preview_value_frequency_monthly",
  daily: "preview_value_check_frequency_daily",
  twice_weekly: "preview_value_check_frequency_twice_weekly",
  formal: "preview_value_voice_tone_formal",
  casual: "preview_value_voice_tone_casual",
  friendly: "preview_value_voice_tone_friendly",
  witty: "preview_value_voice_tone_witty",
  empathetic: "preview_value_voice_tone_empathetic",
  modern: "preview_value_language_style_modern",
  traditional: "preview_value_language_style_traditional",
  direct: "preview_value_language_style_direct",
  low: "preview_value_priority_low",
  medium: "preview_value_priority_medium",
  high: "preview_value_priority_high",
  urgent: "preview_value_priority_urgent",
};

function humanizeKey(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function isAllowedImageHost(value: string): boolean {
  try {
    const { protocol, hostname } = new URL(value);
    return protocol === "https:" && hostname.endsWith(".googleusercontent.com");
  } catch {
    return false;
  }
}

export function ActionApprovalCard({
  title,
  description,
  actionName,
  confirmationData,
  preview,
  onApprove,
}: ActionApprovalCardProps): React.ReactElement | null {
  const t = useTranslations("agent");
  const [isApproving, setIsApproving] = useState(false);
  const [isApproved, setIsApproved] = useState(false);
  const [isRejected, setIsRejected] = useState(false);

  const previewEntries = useMemo((): Array<{
    rawKey: string;
    key: string;
    value: string;
  }> => {
    if (preview === null || preview === undefined) return [];
    if (typeof preview === "string") {
      return [{ rawKey: "preview", key: t("preview_label"), value: preview }];
    }
    if (typeof preview === "object" && !Array.isArray(preview)) {
      return Object.entries(preview as Record<string, unknown>)
        .filter(([key]) => !key.toLowerCase().endsWith("id"))
        .map(([key, value]) => ({
          rawKey: key,
          key:
            PREVIEW_FIELD_LABEL_KEYS[key] !== undefined
              ? t(PREVIEW_FIELD_LABEL_KEYS[key])
              : humanizeKey(key),
          value:
            typeof value === "boolean"
              ? value
                ? t("enabled")
                : t("disabled")
              : typeof value === "string" &&
                  VALUE_LABEL_KEYS[value] !== undefined
                ? t(VALUE_LABEL_KEYS[value])
                : Array.isArray(value)
                  ? value
                      .map((item) =>
                        typeof item === "string" ? item : JSON.stringify(item),
                      )
                      .join(", ")
                  : typeof value === "object" && value !== null
                    ? JSON.stringify(value)
                    : value === undefined || value === null
                      ? ""
                      : String(value),
        }));
    }
    return [
      { rawKey: "preview", key: t("preview_label"), value: String(preview) },
    ];
  }, [preview, t]).filter((entry) => entry.value !== "");

  if (isRejected) {
    return null;
  }

  const handleApprove = async (): Promise<void> => {
    if (!onApprove) {
      toast.error(t("error_approval_not_configured"));
      return;
    }

    setIsApproving(true);
    try {
      await onApprove(actionName, confirmationData);
      setIsApproved(true);
      toast.success(t("action_approved"));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("tool_execution_failed"),
      );
    } finally {
      setIsApproving(false);
    }
  };

  const handleReject = (): void => {
    setIsRejected(true);
    toast(t("action_rejected"));
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="border-brand/30 bg-zinc-950/40 backdrop-blur-xl shadow-xl">
        <CardHeader className="border-b border-white/5 pb-3">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-brand/15 flex items-center justify-center">
              <ShieldCheck className="size-4 text-brand" />
            </div>
            <div className="min-w-0">
              <h4 className="truncate text-sm font-semibold text-white">
                {title}
              </h4>
              <p className="text-xs text-muted-foreground">{description}</p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 pt-4">
          {previewEntries.length > 0 && (
            <div className="space-y-2 rounded-lg border border-white/8 bg-white/5 p-3">
              {previewEntries.map((entry) => {
                // next/image only accepts hosts allowed in next.config, so
                // other URLs stay as text.
                const isImage =
                  entry.rawKey.toLowerCase().includes("image") &&
                  isAllowedImageHost(entry.value);

                return (
                  <div
                    key={entry.key}
                    className="flex items-start justify-between gap-3 text-sm"
                  >
                    <span className="shrink-0 text-muted-foreground">
                      {entry.key}
                    </span>
                    {isImage ? (
                      <div className="flex flex-col items-end gap-1 max-w-[70%]">
                        {/* Through the image optimizer: Chrome blocks some
                            direct Google photo loads (ORB). */}
                        <Image
                          src={entry.value}
                          alt="Post attachment"
                          width={288}
                          height={144}
                          className="max-h-36 w-auto max-w-full rounded-md object-cover border border-white/10"
                        />
                      </div>
                    ) : (
                      <span className="max-w-[70%] break-words text-right text-zinc-200 whitespace-pre-wrap">
                        {entry.value}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {!isApproved ? (
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={() => void handleApprove()}
                disabled={isApproving}
                className="flex-1 bg-brand hover:bg-brand-hover text-white gap-2"
              >
                {isApproving ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    {t("approving")}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4" />
                    {t("approve")}
                  </>
                )}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleReject}
                disabled={isApproving}
                className="gap-2"
              >
                <XCircle className="size-4" />
                {t("reject")}
              </Button>
            </div>
          ) : (
            <Badge variant="outline" className="w-fit">
              {t("approved")}
            </Badge>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
