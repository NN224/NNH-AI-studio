"use client";

import type React from "react";
import { useState, useRef, useCallback } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Copy, Check, MessageCircle, QrCode, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { copyTextToClipboard } from "@/lib/client/clipboard";
import { toSafeFilename } from "@/lib/utils";

export function ReviewLinkPanel({
  reviewUrl,
  locationName,
  variant = "full",
}: {
  reviewUrl: string;
  locationName: string;
  variant?: "full" | "compact";
}): React.JSX.Element {
  const t = useTranslations("review_link");
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);

  const handleCopy = useCallback(async (): Promise<void> => {
    try {
      const success = await copyTextToClipboard(reviewUrl);
      if (success) {
        setCopied(true);
        toast.success(t("copy_toast"));
        setTimeout(() => setCopied(false), 2000);
      } else {
        toast.error(t("copy_failed"));
      }
    } catch {
      toast.error(t("copy_failed"));
    }
  }, [reviewUrl, t]);

  const handleDownloadQr = useCallback((): void => {
    const canvas = qrRef.current?.querySelector("canvas");
    if (!canvas) {
      toast.error(t("download_failed"));
      return;
    }
    try {
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      const slug = toSafeFilename(locationName, "location");
      link.href = dataUrl;
      link.download = `review-qr-${slug}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      toast.error(t("download_failed"));
    }
  }, [locationName, t]);

  const whatsappMessage = t("whatsapp_message", {
    locationName,
    url: reviewUrl,
  });
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`;

  if (variant === "compact") {
    return (
      <div className="rounded-xl border border-white/5 bg-zinc-900/40 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Input
              readOnly
              value={reviewUrl}
              aria-label={t("review_link_label")}
              className="h-9 border-white/10 bg-zinc-950/60 font-mono text-xs text-zinc-300 selection:bg-brand/30"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleCopy}
              className="gap-1.5 text-xs border border-white/10 bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
              aria-label={t("copy")}
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copied ? t("copied") : t("copy")}</span>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs border-white/10 bg-transparent text-zinc-200 hover:border-emerald-500/50 hover:bg-emerald-500/10 hover:text-emerald-400"
            >
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t("whatsapp")}
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-500" />
                <span>{t("whatsapp")}</span>
              </a>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowQr((prev) => !prev)}
              aria-expanded={showQr}
              aria-controls="compact-qr-panel"
              className="gap-1.5 text-xs border-white/10 bg-transparent text-zinc-200 hover:border-brand/50 hover:bg-brand/10 hover:text-brand"
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>{showQr ? t("hide_qr") : t("show_qr")}</span>
            </Button>
          </div>
        </div>

        {showQr && (
          <div
            id="compact-qr-panel"
            ref={qrRef}
            className="mt-4 flex flex-col items-center justify-center rounded-lg border border-white/5 bg-zinc-950/40 p-4"
          >
            <div className="rounded-lg bg-white p-3 shadow-md">
              <QRCodeCanvas
                value={reviewUrl}
                size={180}
                bgColor="#ffffff"
                fgColor="#000000"
                level="Q"
                marginSize={2}
              />
            </div>
            <p className="mt-2.5 max-w-[200px] truncate text-center text-xs font-medium text-zinc-300">
              {locationName}
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleDownloadQr}
              className="mt-3 gap-1.5 text-xs border border-white/10 bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t("download_qr")}</span>
            </Button>
            <p className="mt-2 text-center text-xs text-zinc-500">
              {t("qr_tip")}
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-white/5 bg-zinc-900/40 p-5">
      <div className="grid gap-6 md:grid-cols-[1fr,auto] md:items-start">
        <div className="space-y-4 min-w-0">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">
              {t("panel_title")}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              {t("panel_description")}
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="review-link-input"
              className="text-xs font-medium text-zinc-400"
            >
              {t("review_link_label")}
            </label>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                id="review-link-input"
                readOnly
                value={reviewUrl}
                aria-label={t("review_link_label")}
                className="h-9 border-white/10 bg-zinc-950/60 font-mono text-xs text-zinc-300 selection:bg-brand/30"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleCopy}
                className="shrink-0 gap-1.5 text-xs border border-white/10 bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                aria-label={t("copy")}
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copied ? t("copied") : t("copy")}</span>
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs border-white/10 bg-transparent text-zinc-200 hover:border-emerald-500/50 hover:bg-emerald-500/10 hover:text-emerald-400"
            >
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t("whatsapp")}
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-500" />
                <span>{t("whatsapp")}</span>
              </a>
            </Button>
          </div>
        </div>

        <div
          ref={qrRef}
          className="flex flex-col items-center justify-center rounded-xl border border-white/5 bg-zinc-950/40 p-4 shrink-0"
        >
          <div className="rounded-lg bg-white p-3 shadow-md">
            <QRCodeCanvas
              value={reviewUrl}
              size={180}
              bgColor="#ffffff"
              fgColor="#000000"
              level="Q"
              marginSize={2}
            />
          </div>
          <p className="mt-2.5 max-w-[200px] truncate text-center text-xs font-medium text-zinc-300">
            {locationName}
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleDownloadQr}
            className="mt-3 gap-1.5 text-xs border border-white/10 bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t("download_qr")}</span>
          </Button>
          <p className="mt-2 text-center text-xs text-zinc-500">
            {t("qr_tip")}
          </p>
        </div>
      </div>
    </div>
  );
}
