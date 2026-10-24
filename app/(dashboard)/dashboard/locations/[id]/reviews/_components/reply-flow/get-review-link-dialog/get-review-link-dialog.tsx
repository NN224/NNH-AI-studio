"use client";

import React from "react";
import { MessageCircle, Image, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { sanitizeUrl } from "@/lib/utils";
import { useReviewLinkActions } from "./use-review-link-actions";
import { LinkUnavailableDialog } from "./link-unavailable-dialog";
import { PosterPreview } from "./poster-preview";
import { PosterStylePicker } from "./poster-style-picker";
import { PosterDownloadActions } from "./poster-download-actions";
import { PosterTipsCard } from "./poster-tips-card";
import { PosterMarketingCard } from "./poster-marketing-card";
import { ShareTab } from "./share-tab";

interface GetReviewLinkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locationName: string;
  placeId?: string | null;
  mapsUri?: string | null;
  logoUrl?: string | null;
}

export function GetReviewLinkDialog({
  open,
  onOpenChange,
  locationName,
  placeId,
  mapsUri,
  logoUrl,
}: GetReviewLinkDialogProps): React.JSX.Element {
  const t = useTranslations("reviewLink");

  const safeLogoUrl = sanitizeUrl(logoUrl);

  // Generate the review link
  const reviewLink =
    (placeId ?? "") !== ""
      ? `https://search.google.com/local/writereview?placeid=${placeId}`
      : (mapsUri ?? undefined);
  const safeReviewLink = sanitizeUrl(reviewLink);

  const {
    copied,
    isDownloading,
    selectedStyle,
    setSelectedStyle,
    posterRef,
    handleCopy,
    handleShare,
    handleDownloadPoster,
    handlePrint,
  } = useReviewLinkActions({ safeReviewLink, locationName });

  if (safeReviewLink === null) {
    return <LinkUnavailableDialog open={open} onOpenChange={onOpenChange} />;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl bg-ui-2 border-border max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-ui-12 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand-400" />
            {t("title")}
          </DialogTitle>
          <DialogDescription className="text-ui-7">
            {t("description")}
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="poster" className="mt-4">
          <TabsList className="grid w-full grid-cols-2 bg-ui-3/50">
            <TabsTrigger
              value="poster"
              className="data-[state=active]:bg-brand-500/20"
            >
              <Image className="w-4 h-4 me-2" />
              {t("tab_poster")}
            </TabsTrigger>
            <TabsTrigger
              value="share"
              className="data-[state=active]:bg-brand-500/20"
            >
              <MessageCircle className="w-4 h-4 me-2" />
              {t("tab_share")}
            </TabsTrigger>
          </TabsList>

          {/* ═══════════════════════════════════════════════════════
              POSTER TAB - Ultra Dark Premium Design
          ═══════════════════════════════════════════════════════ */}
          <TabsContent value="poster" className="mt-4">
            <div className="grid lg:grid-cols-[1fr,220px] gap-6">
              {/* Poster Preview */}
              <PosterPreview
                selectedStyle={selectedStyle}
                safeLogoUrl={safeLogoUrl}
                safeReviewLink={safeReviewLink}
                locationName={locationName}
                posterRef={posterRef}
              />

              {/* Controls Sidebar */}
              <div className="space-y-4">
                {/* Style Selection */}
                <PosterStylePicker
                  selectedStyle={selectedStyle}
                  onSelectStyle={setSelectedStyle}
                />

                {/* Download Actions */}
                <PosterDownloadActions
                  isDownloading={isDownloading}
                  onDownload={() => void handleDownloadPoster()}
                  onPrint={() => void handlePrint()}
                />

                {/* Tips */}
                <PosterTipsCard />

                {/* NNH Value Prop */}
                <PosterMarketingCard />
              </div>
            </div>
          </TabsContent>

          {/* ═══════════════════════════════════════════════════════
              SHARE TAB
          ═══════════════════════════════════════════════════════ */}
          <ShareTab
            locationName={locationName}
            safeReviewLink={safeReviewLink}
            copied={copied}
            onCopy={() => void handleCopy()}
            onShare={handleShare}
          />
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
