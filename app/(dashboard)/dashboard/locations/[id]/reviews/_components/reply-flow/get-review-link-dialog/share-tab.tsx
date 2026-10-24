"use client";

import type { JSX } from "react";
import { Copy, Check, ExternalLink, Mail, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TabsContent } from "@/components/ui/tabs";
import { useTranslations } from "next-intl";
import type { SharePlatform } from "./use-review-link-actions";

interface ShareTabProps {
  locationName: string;
  safeReviewLink: string;
  copied: boolean;
  onCopy: () => void;
  onShare: (platform: SharePlatform) => void;
}

export function ShareTab({
  locationName,
  safeReviewLink,
  copied,
  onCopy,
  onShare,
}: ShareTabProps): JSX.Element {
  const t = useTranslations("reviewLink");
  const tLink = useTranslations("review_link");

  return (
    <TabsContent value="share" className="space-y-4 mt-4">
      {/* Location Name */}
      <div className="text-sm text-ui-6">
        {t("for_location")}:{" "}
        <span className="text-ui-12 font-medium">{locationName}</span>
      </div>

      {/* Link Input with Copy Button */}
      <div className="flex gap-2">
        <Input readOnly value={safeReviewLink} className="text-sm font-mono" />
        <Button
          onClick={onCopy}
          variant="outline"
          size="icon"
          aria-label={copied ? tLink("copied") : tLink("copy")}
          className="shrink-0"
        >
          {copied ? (
            <Check className="w-4 h-4" />
          ) : (
            <Copy className="w-4 h-4" />
          )}
        </Button>
      </div>

      {/* Quick Share Actions */}
      <div className="space-y-3">
        <p className="text-xs text-ui-6 font-medium uppercase tracking-wide">
          {t("quick_share")}
        </p>
        <div className="grid grid-cols-3 gap-2">
          <Button
            variant="outline"
            className="flex-col h-auto py-3"
            onClick={() => onShare("whatsapp")}
          >
            <MessageCircle className="w-5 h-5 mb-1 text-muted-foreground" />
            <span className="text-xs text-ui-7">WhatsApp</span>
          </Button>
          <Button
            variant="outline"
            className="flex-col h-auto py-3"
            onClick={() => onShare("email")}
          >
            <Mail className="w-5 h-5 mb-1 text-muted-foreground" />
            <span className="text-xs text-ui-7">Email</span>
          </Button>
          <Button
            variant="outline"
            className="flex-col h-auto py-3"
            onClick={() => onShare("sms")}
          >
            <MessageCircle className="w-5 h-5 mb-1 text-muted-foreground" />
            <span className="text-xs text-ui-7">SMS</span>
          </Button>
        </div>
      </div>

      {/* Pro Tips */}
      <div className="bg-warning-bg/10 border border-warning-border/20 rounded-lg p-3">
        <p className="text-warning text-xs font-medium mb-1">{t("pro_tips")}</p>
        <ul className="text-ui-7 text-xs space-y-1">
          <li>• {t("tip_send_after")}</li>
          <li>• {t("tip_personalize")}</li>
          <li>• {t("tip_best_time")}</li>
        </ul>
      </div>

      {/* Preview Link */}
      <div className="flex justify-end pt-2 border-t border-ui-12/5">
        <Button
          variant="ghost"
          className="text-ui-7 hover:text-ui-12"
          onClick={() => window.open(safeReviewLink, "_blank")}
        >
          <ExternalLink className="w-4 h-4 me-2" />
          {t("preview_link")}
        </Button>
      </div>
    </TabsContent>
  );
}
