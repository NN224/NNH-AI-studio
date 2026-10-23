"use client";

import { useCallback, useRef, useState } from "react";
import type { Dispatch, RefObject, SetStateAction } from "react";
import { toPng } from "html-to-image";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { copyTextToClipboard } from "@/lib/client/clipboard";
import { toSafeFilename } from "@/lib/utils";
import { logError } from "@/lib/logger";
import { posterStyles, type PosterStyle } from "./poster-styles";

export type SharePlatform = "whatsapp" | "email" | "sms";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

interface UseReviewLinkActionsParams {
  safeReviewLink: string | null;
  locationName: string;
}

export function useReviewLinkActions({
  safeReviewLink,
  locationName,
}: UseReviewLinkActionsParams): {
  copied: boolean;
  isDownloading: boolean;
  selectedStyle: PosterStyle;
  setSelectedStyle: Dispatch<SetStateAction<PosterStyle>>;
  posterRef: RefObject<HTMLDivElement | null>;
  handleCopy: () => Promise<void>;
  handleShare: (platform: SharePlatform) => void;
  handleDownloadPoster: () => Promise<void>;
  handlePrint: () => void;
} {
  const t = useTranslations("reviewLink");
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [selectedStyle, setSelectedStyle] = useState<PosterStyle>("modern");
  const posterRef = useRef<HTMLDivElement>(null);

  const style = posterStyles[selectedStyle];

  const handleCopy = async (): Promise<void> => {
    if (safeReviewLink === null) return;

    const copiedSuccessfully = await copyTextToClipboard(safeReviewLink);
    if (copiedSuccessfully) {
      setCopied(true);
      toast.success(t("link_copied"));
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error(t("copy_failed"));
    }
  };

  const handleShare = (platform: SharePlatform): void => {
    if (safeReviewLink === null) return;

    const message = t("share_message", {
      locationName,
      reviewLink: safeReviewLink,
    });

    switch (platform) {
      case "whatsapp":
        window.open(
          `https://wa.me/?text=${encodeURIComponent(message)}`,
          "_blank",
        );
        break;
      case "email":
        window.open(
          `mailto:?subject=${encodeURIComponent(t("email_subject", { locationName }))}&body=${encodeURIComponent(message)}`,
          "_blank",
        );
        break;
      case "sms":
        window.open(`sms:?body=${encodeURIComponent(message)}`, "_blank");
        break;
    }
  };

  const handleDownloadPoster = useCallback(async () => {
    if (!posterRef.current) return;

    setIsDownloading(true);
    try {
      const dataUrl = await toPng(posterRef.current, {
        quality: 1,
        pixelRatio: 3,
        backgroundColor: style.bg,
      });

      const link = document.createElement("a");
      link.download = `${toSafeFilename(locationName, "review-link")}-review-poster.png`;
      link.href = dataUrl;
      link.click();

      toast.success(t("poster_downloaded"));
    } catch (error) {
      logError("Failed to generate poster:", error);
      toast.error(t("poster_failed"));
    } finally {
      setIsDownloading(false);
    }
  }, [locationName, t, style.bg]);

  const handlePrint = useCallback(() => {
    if (!posterRef.current) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error(t("allow_popups"));
      return;
    }

    const posterHtml = posterRef.current.outerHTML;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Review Poster - ${escapeHtml(locationName)}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
              display: flex;
              justify-content: center;
              align-items: center;
              min-height: 100vh;
              background: ${selectedStyle === "minimal" ? "#f5f5f5" : "#18181b"};
            }
            @media print {
              body { background: white; }
            }
          </style>
        </head>
        <body>
          ${posterHtml}
          <script>
            window.onload = () => {
              setTimeout(() => {
                window.print();
                window.close();
              }, 500);
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  }, [locationName, t, selectedStyle]);

  return {
    copied,
    isDownloading,
    selectedStyle,
    setSelectedStyle,
    posterRef,
    handleCopy,
    handleShare,
    handleDownloadPoster,
    handlePrint,
  };
}
