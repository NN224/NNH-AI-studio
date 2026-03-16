"use client";

import React from "react";
import { useState, useRef, useCallback } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toPng } from "html-to-image";
import {
  Copy,
  Check,
  ExternalLink,
  Mail,
  MessageCircle,
  Image,
  Download,
  Printer,
  Star,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { copyTextToClipboard } from "@/lib/client/clipboard";
import { cn, sanitizeUrl, toSafeFilename } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { logError } from "@/lib/logger";

interface GetReviewLinkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locationName: string;
  placeId?: string | null;
  mapsUri?: string | null;
  logoUrl?: string | null;
}

// Poster Design Styles
type PosterStyle = "modern" | "elegant" | "minimal";

const posterStyles: Record<
  PosterStyle,
  {
    name: string;
    bg: string;
    accent: string;
    qrBg: string;
    qrFg: string;
    textPrimary: string;
    textSecondary: string;
    borderColor: string;
  }
> = {
  modern: {
    name: "style_modern",
    bg: "#09090b",
    accent: "#FF6B00",
    qrBg: "#ffffff",
    qrFg: "#FF6B00",
    textPrimary: "#ffffff",
    textSecondary: "#52525b",
    borderColor: "#27272a",
  },
  elegant: {
    name: "style_elegant",
    bg: "#0a0a0a",
    accent: "#FFD700",
    qrBg: "#ffffff",
    qrFg: "#B8860B",
    textPrimary: "#ffffff",
    textSecondary: "#6b7280",
    borderColor: "#374151",
  },
  minimal: {
    name: "style_minimal",
    bg: "#ffffff",
    accent: "#2563eb",
    qrBg: "#f3f4f6",
    qrFg: "#2563eb",
    textPrimary: "#18181b",
    textSecondary: "#71717a",
    borderColor: "#e5e7eb",
  },
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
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
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [selectedStyle, setSelectedStyle] = useState<PosterStyle>("modern");
  const posterRef = useRef<HTMLDivElement>(null);

  const style = posterStyles[selectedStyle];
  const safeLogoUrl = sanitizeUrl(logoUrl);

  // Generate the review link
  const reviewLink =
    (placeId ?? "") !== ""
      ? `https://search.google.com/local/writereview?placeid=${placeId}`
      : (mapsUri ?? undefined);
  const safeReviewLink = sanitizeUrl(reviewLink);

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

  const handleShare = (platform: "whatsapp" | "email" | "sms"): void => {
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

  if (safeReviewLink === null) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md bg-zinc-900 border-orange-500">
          <DialogHeader>
            <DialogTitle className="text-white">
              {t("link_unavailable")}
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              {t("link_unavailable_desc")}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end mt-4">
            <Button variant="outline" onClick={() => void onOpenChange(false)}>
              {t("close")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl bg-zinc-900 border-orange-500 max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-orange-400" />
            {t("title")}
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            {t("description")}
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="poster" className="mt-4">
          <TabsList className="grid w-full grid-cols-2 bg-zinc-800/50">
            <TabsTrigger
              value="poster"
              className="data-[state=active]:bg-orange-500/20"
            >
              <Image className="w-4 h-4 mr-2" />
              {t("tab_poster")}
            </TabsTrigger>
            <TabsTrigger
              value="share"
              className="data-[state=active]:bg-orange-500/20"
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              {t("tab_share")}
            </TabsTrigger>
          </TabsList>

          {/* ═══════════════════════════════════════════════════════
              POSTER TAB - Ultra Dark Premium Design
          ═══════════════════════════════════════════════════════ */}
          <TabsContent value="poster" className="mt-4">
            <div className="grid lg:grid-cols-[1fr,220px] gap-6">
              {/* Poster Preview */}
              <div className="flex justify-center items-start py-4">
                <div
                  ref={posterRef}
                  style={{
                    width: "400px",
                    background: style.bg,
                    borderRadius: "32px",
                    overflow: "hidden",
                    border: `1px solid ${style.borderColor}`,
                    boxShadow:
                      selectedStyle === "minimal"
                        ? "0 25px 50px rgba(0,0,0,0.15)"
                        : "0 50px 100px rgba(0,0,0,0.8)",
                    fontFamily: "Inter, system-ui, -apple-system, sans-serif",
                  }}
                >
                  {/* Accent Line */}
                  <div
                    style={{
                      height: "3px",
                      background:
                        selectedStyle === "elegant"
                          ? `linear-gradient(90deg, transparent, ${style.accent}, #B8860B, ${style.accent}, transparent)`
                          : `linear-gradient(90deg, transparent, ${style.accent}, transparent)`,
                    }}
                  />

                  {/* Content */}
                  <div
                    style={{ padding: "36px 28px 24px", textAlign: "center" }}
                  >
                    {/* Logo */}
                    {(safeLogoUrl ?? "") !== "" ? (
                      <div
                        style={{
                          width: "96px",
                          height: "96px",
                          margin: "0 auto 20px",
                          borderRadius: "24px",
                          overflow: "hidden",
                          border: `2px solid ${style.borderColor}`,
                          boxShadow:
                            selectedStyle === "minimal"
                              ? "0 8px 24px rgba(0,0,0,0.1)"
                              : "0 12px 40px rgba(0,0,0,0.5)",
                        }}
                      >
                        <img
                          src={safeLogoUrl ?? undefined}
                          alt={locationName}
                          crossOrigin="anonymous"
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                        />
                      </div>
                    ) : (
                      <div
                        style={{
                          width: "96px",
                          height: "96px",
                          margin: "0 auto 20px",
                          borderRadius: "24px",
                          background:
                            selectedStyle === "minimal" ? "#f3f4f6" : "#18181b",
                          border: `2px solid ${style.borderColor}`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          boxShadow:
                            selectedStyle === "minimal"
                              ? "0 8px 24px rgba(0,0,0,0.1)"
                              : "0 12px 40px rgba(0,0,0,0.5)",
                        }}
                      >
                        <Star
                          style={{
                            width: "40px",
                            height: "40px",
                            color: style.accent,
                            fill: style.accent,
                          }}
                        />
                      </div>
                    )}

                    {/* Business Name */}
                    <h1
                      style={{
                        fontSize: "26px",
                        fontWeight: "800",
                        color: style.textPrimary,
                        marginBottom: "8px",
                        lineHeight: "1.3",
                      }}
                    >
                      {locationName}
                    </h1>

                    {/* Stars */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "center",
                        gap: "3px",
                        marginBottom: "6px",
                      }}
                    >
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star
                          key={i}
                          style={{
                            width: "22px",
                            height: "22px",
                            fill: style.accent,
                            color: style.accent,
                          }}
                        />
                      ))}
                    </div>

                    {/* Tagline */}
                    <p
                      style={{
                        fontSize: "13px",
                        color: style.textSecondary,
                        marginBottom: "24px",
                      }}
                    >
                      {t("poster_tagline")}
                    </p>

                    {/* QR Section */}
                    <div
                      style={{
                        background:
                          selectedStyle === "minimal" ? "#f9fafb" : "#18181b",
                        border: `1px solid ${style.borderColor}`,
                        borderRadius: "20px",
                        padding: "20px",
                        marginBottom: "16px",
                      }}
                    >
                      <div
                        style={{
                          background: style.qrBg,
                          padding: "14px",
                          borderRadius: "14px",
                          display: "inline-block",
                        }}
                      >
                        <QRCodeSVG
                          value={safeReviewLink}
                          size={150}
                          bgColor={style.qrBg}
                          fgColor={style.qrFg}
                          level="H"
                          includeMargin={false}
                        />
                      </div>
                      <p
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "8px",
                          color: style.accent,
                          fontWeight: "700",
                          fontSize: "14px",
                          marginTop: "14px",
                        }}
                      >
                        {t("poster_scan_text")}
                      </p>
                    </div>

                    {/* Google Badge */}
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        background:
                          selectedStyle === "minimal" ? "#f3f4f6" : "#18181b",
                        border: `1px solid ${style.borderColor}`,
                        padding: "10px 18px",
                        borderRadius: "100px",
                        color: style.textSecondary,
                        fontSize: "12px",
                        fontWeight: "500",
                      }}
                    >
                      {t("poster_google_reviews")}
                    </div>
                  </div>

                  {/* NNH Footer */}
                  <div
                    style={{
                      background:
                        selectedStyle === "minimal"
                          ? "linear-gradient(180deg, #f9fafb 0%, #f3f4f6 100%)"
                          : "linear-gradient(180deg, #18181b 0%, #09090b 100%)",
                      borderTop: `1px solid ${style.borderColor}`,
                      padding: "18px 28px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "12px",
                    }}
                  >
                    {/* NNH Logo */}
                    <img
                      src={
                        typeof window !== "undefined"
                          ? `${window.location.origin}/nnh-logo.png`
                          : "/nnh-logo.png"
                      }
                      alt="NNH AI Studio"
                      crossOrigin="anonymous"
                      style={{
                        width: "42px",
                        height: "42px",
                        borderRadius: "12px",
                        objectFit: "contain",
                      }}
                    />
                    <div>
                      <p
                        style={{
                          fontSize: "16px",
                          fontWeight: "800",
                          color: style.textPrimary,
                          lineHeight: "1.2",
                        }}
                      >
                        NNH AI Studio
                      </p>
                      <p
                        style={{
                          fontSize: "11px",
                          color: style.accent,
                          fontWeight: "500",
                        }}
                      >
                        nnh.ae • Smart Reviews
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Controls Sidebar */}
              <div className="space-y-4">
                {/* Style Selection */}
                <fieldset className="border-0 p-0 m-0">
                  <legend className="text-xs text-zinc-500 font-medium uppercase tracking-wide">
                    {t("poster_style")}
                  </legend>
                  <div className="mt-2 space-y-2">
                    {(Object.keys(posterStyles) as PosterStyle[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedStyle(key)}
                        aria-pressed={selectedStyle === key}
                        className={cn(
                          "w-full px-3 py-2 rounded-lg text-sm text-left transition-all",
                          selectedStyle === key
                            ? "bg-orange-500/20 border border-orange-500/50 text-white"
                            : "bg-zinc-800 border border-white/10 text-zinc-400 hover:border-white/20",
                        )}
                      >
                        {t(posterStyles[key].name)}
                      </button>
                    ))}
                  </div>
                </fieldset>

                {/* Download Actions */}
                <div className="space-y-2">
                  <Button
                    onClick={() => void handleDownloadPoster()}
                    disabled={isDownloading}
                    className="w-full bg-orange-500 hover:bg-orange-600 h-12 text-base font-semibold"
                  >
                    <Download className="w-5 h-5 mr-2" />
                    {isDownloading ? t("generating") : t("download_png")}
                  </Button>
                  <Button
                    onClick={() => void handlePrint()}
                    variant="outline"
                    className="w-full h-11"
                  >
                    <Printer className="w-4 h-4 mr-2" />
                    {t("print_poster")}
                  </Button>
                </div>

                {/* Tips */}
                <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-4">
                  <p className="text-orange-400 text-sm font-semibold mb-2">
                    {t("pro_tips")}
                  </p>
                  <ul className="text-zinc-400 text-xs space-y-1.5">
                    <li>• {t("tip_print_size")}</li>
                    <li>• {t("tip_checkout")}</li>
                    <li>• {t("tip_laminate")}</li>
                    <li>• {t("tip_receipts")}</li>
                  </ul>
                </div>

                {/* NNH Value Prop */}
                <div className="bg-zinc-800/50 border border-zinc-700/50 rounded-xl p-4">
                  <p className="text-zinc-300 text-sm font-semibold mb-1">
                    {t("marketing_bonus")}
                  </p>
                  <p className="text-zinc-500 text-xs">
                    {t("marketing_bonus_desc")}
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ═══════════════════════════════════════════════════════
              SHARE TAB
          ═══════════════════════════════════════════════════════ */}
          <TabsContent value="share" className="space-y-4 mt-4">
            {/* Location Name */}
            <div className="text-sm text-zinc-500">
              {t("for_location")}:{" "}
              <span className="text-white font-medium">{locationName}</span>
            </div>

            {/* Link Input with Copy Button */}
            <div className="flex gap-2">
              <Input
                readOnly
                value={safeReviewLink}
                className="bg-zinc-800 border-white/10 text-zinc-300 text-sm font-mono"
              />
              <Button
                onClick={() => void handleCopy()}
                variant="outline"
                className={cn(
                  "shrink-0 transition-all",
                  copied &&
                    "bg-orange-500/20 border-orange-500/50 text-orange-400",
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
              <p className="text-xs text-zinc-500 font-medium uppercase tracking-wide">
                {t("quick_share")}
              </p>
              <div className="grid grid-cols-3 gap-2">
                <Button
                  variant="outline"
                  className="flex-col h-auto py-3 bg-zinc-800/50 border-white/10 hover:bg-green-500/10 hover:border-green-500/30"
                  onClick={() => void handleShare("whatsapp")}
                >
                  <MessageCircle className="w-5 h-5 mb-1 text-green-400" />
                  <span className="text-xs text-zinc-400">WhatsApp</span>
                </Button>
                <Button
                  variant="outline"
                  className="flex-col h-auto py-3 bg-zinc-800/50 border-white/10 hover:bg-blue-500/10 hover:border-blue-500/30"
                  onClick={() => void handleShare("email")}
                >
                  <Mail className="w-5 h-5 mb-1 text-blue-400" />
                  <span className="text-xs text-zinc-400">Email</span>
                </Button>
                <Button
                  variant="outline"
                  className="flex-col h-auto py-3 bg-zinc-800/50 border-white/10 hover:bg-purple-500/10 hover:border-purple-500/30"
                  onClick={() => void handleShare("sms")}
                >
                  <MessageCircle className="w-5 h-5 mb-1 text-purple-400" />
                  <span className="text-xs text-zinc-400">SMS</span>
                </Button>
              </div>
            </div>

            {/* Pro Tips */}
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
              <p className="text-amber-400 text-xs font-medium mb-1">
                {t("pro_tips")}
              </p>
              <ul className="text-zinc-400 text-xs space-y-1">
                <li>• {t("tip_send_after")}</li>
                <li>• {t("tip_personalize")}</li>
                <li>• {t("tip_best_time")}</li>
              </ul>
            </div>

            {/* Preview Link */}
            <div className="flex justify-end pt-2 border-t border-white/5">
              <Button
                variant="ghost"
                className="text-zinc-400 hover:text-white"
                onClick={() => window.open(safeReviewLink, "_blank")}
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                {t("preview_link")}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
