"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ArrowRight, FileText, Loader2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { generateDescription } from "@/app/actions/ai-description";
import { saveProfileChanges } from "@/app/actions/profile-save";
import { logError } from "@/lib/logger";

const MAX_LENGTH = 750;

interface AiDescriptionFixProps {
  locationId: string;
  /** Current description length; 0 when missing. */
  length: number;
  /** Plan includes the description optimizer. */
  canUseAi: boolean;
}

// The description gap in the queue. Paid plans can have the AI write a draft,
// edit it here, and publish it through the Profile tab's save action.
export function AiDescriptionFix({
  locationId,
  length,
  canUseAi,
}: AiDescriptionFixProps): React.JSX.Element {
  const t = useTranslations("overview_ai_fix");
  const tSave = useTranslations("profile");
  const router = useRouter();
  const [draft, setDraft] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleGenerate = async (): Promise<void> => {
    setIsGenerating(true);
    try {
      const result = await generateDescription({
        locationId,
        tone: "professional",
      });
      const text = result.data?.description ?? "";
      if (result.success && text !== "") {
        setDraft(text);
      } else {
        toast.error(result.error ?? t("generate_failed"));
      }
    } catch (error) {
      logError("Overview description generate error:", error);
      toast.error(t("generate_failed"));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async (): Promise<void> => {
    if (draft === null) return;
    setIsSaving(true);
    try {
      const result = await saveProfileChanges({
        locationId,
        changes: { description: draft.trim() },
      });
      const status = result.success ? result.data?.status : undefined;
      if (status === "saved" || status === "unchanged") {
        toast.success(tSave("save.saved_to_google"));
        setDraft(null);
        router.refresh();
      } else if (status === "reconnect") {
        toast.error(tSave("save.reconnect_required"));
      } else if (result.data?.status === "invalid") {
        toast.error(tSave("save.invalid_description"));
      } else if (result.data?.status === "rejected") {
        toast.error(
          tSave("save.rejected", { message: result.data.googleMessage }),
        );
      } else {
        toast.error(result.error ?? tSave("save.generic_error"));
      }
    } catch (error) {
      logError("Overview description save error:", error);
      toast.error(tSave("save.generic_error"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card size="compact" className="gap-3 p-5">
      <div className="flex items-start gap-3">
        <FileText className="mt-0.5 size-5 shrink-0 text-warning" />
        <div className="min-w-0 space-y-1">
          <h3 className="text-base font-semibold text-ui-12">
            {length === 0 ? t("title_missing") : t("title_short", { length })}
          </h3>
          <p className="text-sm text-ui-8">{t("why")}</p>
        </div>
      </div>

      {draft !== null ? (
        <div className="space-y-2">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value.slice(0, MAX_LENGTH))}
            rows={6}
            aria-label={t("draft_label")}
            disabled={isSaving}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Badge variant="outline">
              {t("characters", { current: draft.length, max: MAX_LENGTH })}
            </Badge>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDraft(null)}
                disabled={isSaving}
              >
                {t("discard")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSave}
                disabled={isSaving || draft.trim() === ""}
              >
                {isSaving && <Loader2 className="size-4 animate-spin" />}
                {t("save")}
              </Button>
            </div>
          </div>
        </div>
      ) : canUseAi ? (
        <div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleGenerate}
            disabled={isGenerating}
          >
            {isGenerating ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Sparkles className="size-4" />
            )}
            {isGenerating ? t("generating") : t("generate")}
          </Button>
        </div>
      ) : (
        <div>
          <Button asChild variant="outline" size="sm">
            <Link
              href={`/dashboard/locations/${locationId}/profile#description`}
            >
              {t("open_profile")}
              <ArrowRight className="size-3.5 rtl:rotate-180" />
            </Link>
          </Button>
        </div>
      )}
    </Card>
  );
}
