"use client";

import type { JSX } from "react";
import { Copy, Check, ExternalLink, Mail, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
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

  return (
    <TabsContent value="share" className="space-y-4 mt-4">
      {/* Location Name */}
      <div className="text-sm text-ui-6">
        {t("for_location")}:{" "}
        <span className="text-ui-12 font-medium">{locationName}</span>
      </div>

      {/* Link Input with Copy Button */}
      <div className="flex gap-2">
        <Input
          readOnly
          value={safeReviewLink}
          className="bg-ui-3 border-ui-12/10 text-ui-8 text-sm font-mono"
        />
        <Button
          onClick={onCopy}
          variant="outline"
          className={cn(
            "shrink-0 transition-all",
            copied && "bg-brand-500/20 border-border text-brand-400",
          )}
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
            className="flex-col h-auto py-3 bg-ui-3/50 border-ui-12/10 hover:bg-green-500/10 hover:border-green-500/30"
            onClick={() => onShare("whatsapp")}
          >
            <MessageCircle className="w-5 h-5 mb-1 text-green-400" />
            <span className="text-xs text-ui-7">WhatsApp</span>
          </Button>
          <Button
            variant="outline"
            className="flex-col h-auto py-3 bg-ui-3/50 border-ui-12/10 hover:bg-blue-500/10 hover:border-blue-500/30"
            onClick={() => onShare("email")}
          >
            <Mail className="w-5 h-5 mb-1 text-blue-400" />
            <span className="text-xs text-ui-7">Email</span>
          </Button>
          <Button
            variant="outline"
            className="flex-col h-auto py-3 bg-ui-3/50 border-ui-12/10 hover:bg-purple-500/10 hover:border-purple-500/30"
            onClick={() => onShare("sms")}
          >
            <MessageCircle className="w-5 h-5 mb-1 text-purple-400" />
            <span className="text-xs text-ui-7">SMS</span>
          </Button>
        </div>
      </div>

      {/* Pro Tips */}
      <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
        <p className="text-amber-400 text-xs font-medium mb-1">
          {t("pro_tips")}
        </p>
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
          <ExternalLink className="w-4 h-4 mr-2" />
          {t("preview_link")}
        </Button>
      </div>
    </TabsContent>
  );
}
