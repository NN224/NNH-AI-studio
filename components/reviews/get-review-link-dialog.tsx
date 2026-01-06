"use client";

import { useState, useRef, useCallback } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toPng } from "html-to-image";
import {
  Copy,
  Check,
  ExternalLink,
  Mail,
  MessageCircle,
  Link2,
  Image,
  Download,
  Printer,
  Star,
  ChevronRight,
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
import { cn } from "@/lib/utils";

interface GetReviewLinkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locationName: string;
  placeId?: string | null;
  mapsUri?: string | null;
  logoUrl?: string | null;
}

// Poster Style Options
type PosterStyle = "modern" | "elegant" | "minimal";

const posterStyles: Record<PosterStyle, {
  name: string;
  bg: string;
  accent: string;
  text: string;
  subtext: string;
  qrBg: string;
  qrFg: string;
  borderColor: string;
}> = {
  modern: {
    name: "Modern Dark",
    bg: "linear-gradient(135deg, #18181b 0%, #27272a 50%, #18181b 100%)",
    accent: "#10b981",
    text: "#ffffff",
    subtext: "#a1a1aa",
    qrBg: "#18181b",
    qrFg: "#10b981",
    borderColor: "#27272a",
  },
  elegant: {
    name: "Elegant Gold",
    bg: "linear-gradient(135deg, #09090b 0%, #18181b 50%, #09090b 100%)",
    accent: "#f59e0b",
    text: "#ffffff",
    subtext: "#71717a",
    qrBg: "#09090b",
    qrFg: "#f59e0b",
    borderColor: "#27272a",
  },
  minimal: {
    name: "Clean White",
    bg: "#ffffff",
    accent: "#2563eb",
    text: "#18181b",
    subtext: "#71717a",
    qrBg: "#ffffff",
    qrFg: "#2563eb",
    borderColor: "#e4e4e7",
  },
};

export function GetReviewLinkDialog({
  open,
  onOpenChange,
  locationName,
  placeId,
  mapsUri,
  logoUrl,
}: GetReviewLinkDialogProps) {
  const [copied, setCopied] = useState(false);
  const [selectedStyle, setSelectedStyle] = useState<PosterStyle>("modern");
  const [isDownloading, setIsDownloading] = useState(false);
  const posterRef = useRef<HTMLDivElement>(null);

  // Generate the review link
  const reviewLink = placeId
    ? `https://search.google.com/local/writereview?placeid=${placeId}`
    : mapsUri;

  const style = posterStyles[selectedStyle];

  const handleCopy = async () => {
    if (!reviewLink) return;

    try {
      await navigator.clipboard.writeText(reviewLink);
      setCopied(true);
      toast.success("Link copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy link");
    }
  };

  const handleShare = (platform: "whatsapp" | "email" | "sms") => {
    if (!reviewLink) return;

    const message = `Hi! We'd love to hear about your experience at ${locationName}. Please leave us a review: ${reviewLink}`;

    switch (platform) {
      case "whatsapp":
        window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank");
        break;
      case "email":
        window.open(
          `mailto:?subject=${encodeURIComponent(`Review ${locationName}`)}&body=${encodeURIComponent(message)}`,
          "_blank"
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
        backgroundColor: selectedStyle === "minimal" ? "#ffffff" : "#18181b",
      });

      const link = document.createElement("a");
      link.download = `${locationName.replace(/[^a-z0-9]/gi, "-")}-review-poster.png`;
      link.href = dataUrl;
      link.click();

      toast.success("Poster downloaded! Ready to print 🎉");
    } catch (error) {
      console.error("Failed to generate poster:", error);
      toast.error("Failed to generate poster");
    } finally {
      setIsDownloading(false);
    }
  }, [locationName, selectedStyle]);

  const handlePrint = useCallback(() => {
    if (!posterRef.current) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Please allow popups to print");
      return;
    }

    const posterHtml = posterRef.current.outerHTML;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Review Poster - ${locationName}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              display: flex; 
              justify-content: center; 
              align-items: center; 
              min-height: 100vh;
              background: #f5f5f5;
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
  }, [locationName]);

  if (!reviewLink) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md bg-zinc-900 border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white">Review Link Unavailable</DialogTitle>
            <DialogDescription className="text-zinc-400">
              We couldn&apos;t find a review link for this location. Please sync your location data from Google.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end mt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl bg-zinc-900 border-white/10 max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Link2 className="w-5 h-5 text-emerald-400" />
            Get More Reviews
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            Share this link or print a poster for your business.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="share" className="mt-4">
          <TabsList className="grid w-full grid-cols-2 bg-zinc-800/50">
            <TabsTrigger value="share" className="data-[state=active]:bg-emerald-500/20">
              <MessageCircle className="w-4 h-4 mr-2" />
              Share Link
            </TabsTrigger>
            <TabsTrigger value="poster" className="data-[state=active]:bg-emerald-500/20">
              <Image className="w-4 h-4 mr-2" />
              Print Poster
            </TabsTrigger>
          </TabsList>

          {/* Share Tab */}
          <TabsContent value="share" className="space-y-4 mt-4">
            {/* Location Name */}
            <div className="text-sm text-zinc-500">
              For: <span className="text-white font-medium">{locationName}</span>
            </div>

            {/* Link Input with Copy Button */}
            <div className="flex gap-2">
              <Input
                readOnly
                value={reviewLink}
                className="bg-zinc-800 border-white/10 text-zinc-300 text-sm font-mono"
              />
              <Button
                onClick={handleCopy}
                variant="outline"
                className={cn(
                  "shrink-0 transition-all",
                  copied && "bg-emerald-500/20 border-emerald-500/50 text-emerald-400"
                )}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>

            {/* Quick Actions */}
            <div className="space-y-3">
              <p className="text-xs text-zinc-500 font-medium uppercase tracking-wide">
                Quick Share
              </p>
              <div className="grid grid-cols-3 gap-2">
                <Button
                  variant="outline"
                  className="flex-col h-auto py-3 bg-zinc-800/50 border-white/10 hover:bg-emerald-500/10 hover:border-emerald-500/30"
                  onClick={() => handleShare("whatsapp")}
                >
                  <MessageCircle className="w-5 h-5 mb-1 text-emerald-400" />
                  <span className="text-xs text-zinc-400">WhatsApp</span>
                </Button>
                <Button
                  variant="outline"
                  className="flex-col h-auto py-3 bg-zinc-800/50 border-white/10 hover:bg-blue-500/10 hover:border-blue-500/30"
                  onClick={() => handleShare("email")}
                >
                  <Mail className="w-5 h-5 mb-1 text-blue-400" />
                  <span className="text-xs text-zinc-400">Email</span>
                </Button>
                <Button
                  variant="outline"
                  className="flex-col h-auto py-3 bg-zinc-800/50 border-white/10 hover:bg-purple-500/10 hover:border-purple-500/30"
                  onClick={() => handleShare("sms")}
                >
                  <MessageCircle className="w-5 h-5 mb-1 text-purple-400" />
                  <span className="text-xs text-zinc-400">SMS</span>
                </Button>
              </div>
            </div>

            {/* Pro Tips */}
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
              <p className="text-amber-400 text-xs font-medium mb-1">💡 Pro Tips</p>
              <ul className="text-zinc-400 text-xs space-y-1">
                <li>• Send to customers right after a positive interaction</li>
                <li>• Include a personalized message thanking them</li>
                <li>• Best time: within 24 hours of their visit</li>
              </ul>
            </div>

            {/* Preview Link */}
            <div className="flex justify-end pt-2 border-t border-white/5">
              <Button
                variant="ghost"
                className="text-zinc-400 hover:text-white"
                onClick={() => window.open(reviewLink, "_blank")}
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                Preview Link
              </Button>
            </div>
          </TabsContent>

          {/* Poster Tab */}
          <TabsContent value="poster" className="mt-4">
            <div className="grid lg:grid-cols-[1fr,200px] gap-6">
              {/* Poster Preview */}
              <div className="flex justify-center">
                <div
                  ref={posterRef}
                  style={{
                    width: "320px",
                    aspectRatio: "3/4",
                    background: style.bg,
                    borderRadius: "16px",
                    overflow: "hidden",
                    boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
                    border: `1px solid ${style.borderColor}`,
                  }}
                >
                  <div style={{ height: "100%", display: "flex", flexDirection: "column", padding: "32px" }}>
                    {/* Header */}
                    <div style={{ textAlign: "center", marginBottom: "24px" }}>
                      {/* Logo */}
                      {logoUrl ? (
                        <div
                          style={{
                            width: "64px",
                            height: "64px",
                            margin: "0 auto 16px",
                            borderRadius: "12px",
                            overflow: "hidden",
                            background: "rgba(255,255,255,0.1)",
                          }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={logoUrl}
                            alt={locationName}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        </div>
                      ) : (
                        <div
                          style={{
                            width: "64px",
                            height: "64px",
                            margin: "0 auto 16px",
                            borderRadius: "12px",
                            background: selectedStyle === "minimal" ? "#f4f4f5" : "rgba(255,255,255,0.1)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Star style={{ width: "32px", height: "32px", color: style.accent }} />
                        </div>
                      )}

                      {/* Business Name */}
                      <h1
                        style={{
                          fontSize: "20px",
                          fontWeight: "700",
                          color: style.text,
                          marginBottom: "4px",
                          fontFamily: "system-ui, -apple-system, sans-serif",
                        }}
                      >
                        {locationName}
                      </h1>
                      <p
                        style={{
                          fontSize: "12px",
                          color: style.subtext,
                          fontFamily: "system-ui, -apple-system, sans-serif",
                        }}
                      >
                        We value your feedback!
                      </p>
                    </div>

                    {/* QR Code Section */}
                    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                      <div
                        style={{
                          padding: "16px",
                          borderRadius: "16px",
                          marginBottom: "16px",
                          background: selectedStyle === "minimal" ? "#fafafa" : "rgba(255,255,255,0.1)",
                          border: selectedStyle === "minimal" ? "1px solid #e4e4e7" : "none",
                        }}
                      >
                        <QRCodeSVG
                          value={reviewLink}
                          size={140}
                          bgColor={style.qrBg}
                          fgColor={style.qrFg}
                          level="H"
                          includeMargin={false}
                        />
                      </div>

                      {/* Call to Action */}
                      <p
                        style={{
                          fontSize: "14px",
                          fontWeight: "600",
                          color: style.accent,
                          marginBottom: "4px",
                          fontFamily: "system-ui, -apple-system, sans-serif",
                        }}
                      >
                        Scan to Leave a Review
                      </p>
                      <p
                        style={{
                          fontSize: "10px",
                          color: style.subtext,
                          fontFamily: "system-ui, -apple-system, sans-serif",
                        }}
                      >
                        Point your phone camera at the QR code
                      </p>

                      {/* Stars */}
                      <div style={{ display: "flex", gap: "4px", marginTop: "16px" }}>
                        {[1, 2, 3, 4, 5].map((i) => (
                          <Star
                            key={i}
                            style={{
                              width: "20px",
                              height: "20px",
                              fill: style.accent,
                              color: style.accent,
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Footer - Platform Branding */}
                    <div
                      style={{
                        marginTop: "24px",
                        paddingTop: "16px",
                        borderTop: `1px solid ${selectedStyle === "minimal" ? "#e4e4e7" : "rgba(255,255,255,0.1)"}`,
                        textAlign: "center",
                      }}
                    >
                      <p
                        style={{
                          fontSize: "9px",
                          textTransform: "uppercase",
                          letterSpacing: "0.1em",
                          color: style.subtext,
                          marginBottom: "4px",
                          fontFamily: "system-ui, -apple-system, sans-serif",
                        }}
                      >
                        Powered by
                      </p>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                        <div
                          style={{
                            width: "20px",
                            height: "20px",
                            borderRadius: "6px",
                            background: selectedStyle === "minimal" ? "#10b981" : "rgba(16, 185, 129, 0.2)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "10px",
                            fontWeight: "700",
                            color: selectedStyle === "minimal" ? "#ffffff" : "#10b981",
                            fontFamily: "system-ui, -apple-system, sans-serif",
                          }}
                        >
                          N
                        </div>
                        <span
                          style={{
                            fontSize: "12px",
                            fontWeight: "600",
                            color: style.text,
                            fontFamily: "system-ui, -apple-system, sans-serif",
                          }}
                        >
                          NNH AI Studio
                        </span>
                      </div>
                      <p
                        style={{
                          fontSize: "9px",
                          color: style.subtext,
                          marginTop: "4px",
                          fontFamily: "system-ui, -apple-system, sans-serif",
                        }}
                      >
                        nnh.ae
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Controls */}
              <div className="space-y-4">
                {/* Style Selection */}
                <div>
                  <label className="text-xs text-zinc-500 font-medium uppercase tracking-wide">
                    Style
                  </label>
                  <div className="mt-2 space-y-2">
                    {(Object.keys(posterStyles) as PosterStyle[]).map((key) => (
                      <button
                        key={key}
                        onClick={() => setSelectedStyle(key)}
                        className={cn(
                          "w-full px-3 py-2 rounded-lg text-sm text-left transition-all",
                          selectedStyle === key
                            ? "bg-emerald-500/20 border border-emerald-500/50 text-white"
                            : "bg-zinc-800 border border-white/10 text-zinc-400 hover:border-white/20"
                        )}
                      >
                        {posterStyles[key].name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="space-y-2">
                  <Button
                    onClick={handleDownloadPoster}
                    disabled={isDownloading}
                    className="w-full bg-emerald-500 hover:bg-emerald-600"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    {isDownloading ? "Generating..." : "Download PNG"}
                  </Button>
                  <Button onClick={handlePrint} variant="outline" className="w-full">
                    <Printer className="w-4 h-4 mr-2" />
                    Print
                  </Button>
                </div>

                {/* Tips */}
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
                  <p className="text-amber-400 text-xs font-medium mb-1">💡 Tips</p>
                  <ul className="text-zinc-400 text-xs space-y-1">
                    <li>• Print on A4 or Letter</li>
                    <li>• Display near checkout</li>
                    <li>• Laminate for durability</li>
                  </ul>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
