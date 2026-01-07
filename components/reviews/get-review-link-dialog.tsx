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
import { cn } from "@/lib/utils";

interface GetReviewLinkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locationName: string;
  placeId?: string | null;
  mapsUri?: string | null;
  logoUrl?: string | null;
}

// Poster Style Options - Premium Designs
type PosterStyle = "premium-dark" | "premium-gold" | "premium-gradient";

const posterStyles: Record<PosterStyle, {
  name: string;
  bg: string;
  accent: string;
  text: string;
  subtext: string;
  qrFg: string;
  starColor: string;
  nnh: string;
}> = {
  "premium-dark": {
    name: "Premium Dark",
    bg: "linear-gradient(180deg, #1a1a1a 0%, #0d0d0d 100%)",
    accent: "#10b981",
    text: "#ffffff",
    subtext: "#71717a",
    qrFg: "#10b981",
    starColor: "#fbbf24",
    nnh: "#10b981",
  },
  "premium-gold": {
    name: "Luxury Gold",
    bg: "linear-gradient(180deg, #1c1917 0%, #0c0a09 100%)",
    accent: "#f59e0b",
    text: "#ffffff",
    subtext: "#a8a29e",
    qrFg: "#f59e0b",
    starColor: "#f59e0b",
    nnh: "#f59e0b",
  },
  "premium-gradient": {
    name: "Modern Gradient",
    bg: "linear-gradient(135deg, #065f46 0%, #064e3b 50%, #022c22 100%)",
    accent: "#34d399",
    text: "#ffffff",
    subtext: "#a7f3d0",
    qrFg: "#ffffff",
    starColor: "#fcd34d",
    nnh: "#34d399",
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
  const [selectedStyle, setSelectedStyle] = useState<PosterStyle>("premium-dark");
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
        backgroundColor: "#000000",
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
  }, [locationName]);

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
      <DialogContent className="max-w-4xl bg-zinc-900 border-white/10 max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            Get More Reviews
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            Share link or print a professional poster with QR code
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="poster" className="mt-4">
          <TabsList className="grid w-full grid-cols-2 bg-zinc-800/50">
            <TabsTrigger value="poster" className="data-[state=active]:bg-emerald-500/20">
              <Image className="w-4 h-4 mr-2" />
              🎨 Print Poster
            </TabsTrigger>
            <TabsTrigger value="share" className="data-[state=active]:bg-emerald-500/20">
              <MessageCircle className="w-4 h-4 mr-2" />
              Share Link
            </TabsTrigger>
          </TabsList>

          {/* ═══════════════════════════════════════════════════════
              POSTER TAB - Premium Design with NNH Branding
          ═══════════════════════════════════════════════════════ */}
          <TabsContent value="poster" className="mt-4">
            <div className="grid lg:grid-cols-[1fr,220px] gap-6">
              {/* Poster Preview */}
              <div className="flex justify-center items-start py-4">
                <div
                  ref={posterRef}
                  style={{
                    width: "340px",
                    minHeight: "480px",
                    background: style.bg,
                    borderRadius: "24px",
                    overflow: "hidden",
                    boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.8)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  {/* Main Content Area */}
                  <div style={{ 
                    flex: 1, 
                    padding: "32px 24px 20px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                  }}>
                    {/* Logo */}
                    {logoUrl ? (
                      <div
                        style={{
                          width: "80px",
                          height: "80px",
                          borderRadius: "20px",
                          overflow: "hidden",
                          marginBottom: "20px",
                          boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                          border: "3px solid rgba(255,255,255,0.1)",
                        }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={logoUrl}
                          alt={locationName}
                          crossOrigin="anonymous"
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      </div>
                    ) : (
                      <div
                        style={{
                          width: "80px",
                          height: "80px",
                          borderRadius: "20px",
                          background: `linear-gradient(135deg, ${style.accent}33, ${style.accent}11)`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          marginBottom: "20px",
                          border: `2px solid ${style.accent}44`,
                        }}
                      >
                        <Star style={{ width: "40px", height: "40px", color: style.starColor, fill: style.starColor }} />
                      </div>
                    )}

                    {/* Business Name */}
                    <h1
                      style={{
                        fontSize: "22px",
                        fontWeight: "700",
                        color: style.text,
                        textAlign: "center",
                        marginBottom: "8px",
                        fontFamily: "system-ui, -apple-system, sans-serif",
                        lineHeight: "1.3",
                        maxWidth: "280px",
                      }}
                    >
                      {locationName}
                    </h1>

                    {/* Stars Row */}
                    <div style={{ display: "flex", gap: "4px", marginBottom: "8px" }}>
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star
                          key={i}
                          style={{
                            width: "24px",
                            height: "24px",
                            fill: style.starColor,
                            color: style.starColor,
                          }}
                        />
                      ))}
                    </div>

                    {/* Tagline */}
                    <p
                      style={{
                        fontSize: "14px",
                        color: style.subtext,
                        textAlign: "center",
                        marginBottom: "24px",
                        fontFamily: "system-ui, -apple-system, sans-serif",
                      }}
                    >
                      We&apos;d love your feedback!
                    </p>

                    {/* QR Code */}
                    <div
                      style={{
                        padding: "16px",
                        borderRadius: "20px",
                        background: "#ffffff",
                        boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
                        marginBottom: "16px",
                      }}
                    >
                      <QRCodeSVG
                        value={reviewLink}
                        size={160}
                        bgColor="#ffffff"
                        fgColor={style.qrFg}
                        level="H"
                        includeMargin={false}
                      />
                    </div>

                    {/* Scan Text */}
                    <div
                      style={{
                        background: `${style.accent}22`,
                        padding: "10px 20px",
                        borderRadius: "12px",
                        border: `1px solid ${style.accent}44`,
                      }}
                    >
                      <p
                        style={{
                          fontSize: "14px",
                          fontWeight: "600",
                          color: style.accent,
                          textAlign: "center",
                          fontFamily: "system-ui, -apple-system, sans-serif",
                        }}
                      >
                        📱 Scan to Leave a Review
                      </p>
                    </div>
                  </div>

                  {/* ═══════════════════════════════════════════════════════
                      NNH BRANDING FOOTER - Always Visible!
                  ═══════════════════════════════════════════════════════ */}
                  <div
                    style={{
                      padding: "16px 24px",
                      background: "rgba(0,0,0,0.5)",
                      borderTop: "1px solid rgba(255,255,255,0.1)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "12px" }}>
                      {/* NNH Logo - Actual Image */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={typeof window !== 'undefined' ? `${window.location.origin}/nnh-logo.png` : '/nnh-logo.png'}
                        alt="NNH AI Studio"
                        crossOrigin="anonymous"
                        style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "8px",
                          objectFit: "contain",
                        }}
                      />
                      <div>
                        <p
                          style={{
                            fontSize: "15px",
                            fontWeight: "700",
                            color: "#ffffff",
                            fontFamily: "system-ui, -apple-system, sans-serif",
                            lineHeight: "1.2",
                          }}
                        >
                          NNH AI Studio
                        </p>
                        <p
                          style={{
                            fontSize: "11px",
                            color: style.subtext,
                            fontFamily: "system-ui, -apple-system, sans-serif",
                          }}
                        >
                          nnh.ae • Smart Review Management
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Controls Sidebar */}
              <div className="space-y-4">
                {/* Style Selection */}
                <div>
                  <label className="text-xs text-zinc-500 font-medium uppercase tracking-wide">
                    Choose Style
                  </label>
                  <div className="mt-2 space-y-2">
                    {(Object.keys(posterStyles) as PosterStyle[]).map((key) => (
                      <button
                        key={key}
                        onClick={() => setSelectedStyle(key)}
                        className={cn(
                          "w-full px-3 py-2.5 rounded-lg text-sm text-left transition-all flex items-center gap-2",
                          selectedStyle === key
                            ? "bg-emerald-500/20 border-2 border-emerald-500/50 text-white"
                            : "bg-zinc-800 border-2 border-transparent text-zinc-400 hover:border-white/20"
                        )}
                      >
                        <div 
                          className="w-4 h-4 rounded-full" 
                          style={{ background: posterStyles[key].accent }}
                        />
                        {posterStyles[key].name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Download Actions */}
                <div className="space-y-2 pt-2">
                  <Button
                    onClick={handleDownloadPoster}
                    disabled={isDownloading}
                    className="w-full bg-emerald-500 hover:bg-emerald-600 h-11"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    {isDownloading ? "Generating..." : "Download PNG"}
                  </Button>
                  <Button onClick={handlePrint} variant="outline" className="w-full h-10">
                    <Printer className="w-4 h-4 mr-2" />
                    Print
                  </Button>
                </div>

                {/* Tips */}
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
                  <p className="text-amber-400 text-xs font-medium mb-2">💡 Pro Tips</p>
                  <ul className="text-zinc-400 text-[11px] space-y-1">
                    <li>• Print on A4 or Letter size</li>
                    <li>• Place near checkout counter</li>
                    <li>• Laminate for durability</li>
                    <li>• Add to receipts or cards</li>
                  </ul>
                </div>

                {/* NNH Value Prop */}
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3">
                  <p className="text-emerald-400 text-xs font-medium mb-1">🚀 Marketing Bonus</p>
                  <p className="text-zinc-400 text-[11px]">
                    Every poster promotes NNH AI Studio - helping us grow while you get more reviews!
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

            {/* Quick Share Actions */}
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
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
