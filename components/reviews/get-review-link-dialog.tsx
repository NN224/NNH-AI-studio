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

export function GetReviewLinkDialog({
  open,
  onOpenChange,
  locationName,
  placeId,
  mapsUri,
  logoUrl,
}: GetReviewLinkDialogProps) {
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const posterRef = useRef<HTMLDivElement>(null);

  // Generate the review link
  const reviewLink = placeId
    ? `https://search.google.com/local/writereview?placeid=${placeId}`
    : mapsUri;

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
        backgroundColor: "#09090b",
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
            <Sparkles className="w-5 h-5 text-orange-400" />
            Get More Reviews
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            Share link or print a professional poster with QR code
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="poster" className="mt-4">
          <TabsList className="grid w-full grid-cols-2 bg-zinc-800/50">
            <TabsTrigger value="poster" className="data-[state=active]:bg-orange-500/20">
              <Image className="w-4 h-4 mr-2" />
              🎨 Print Poster
            </TabsTrigger>
            <TabsTrigger value="share" className="data-[state=active]:bg-orange-500/20">
              <MessageCircle className="w-4 h-4 mr-2" />
              Share Link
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
                    background: "#09090b",
                    borderRadius: "32px",
                    overflow: "hidden",
                    border: "1px solid #27272a",
                    boxShadow: "0 50px 100px rgba(0,0,0,0.8)",
                    fontFamily: "Inter, system-ui, -apple-system, sans-serif",
                  }}
                >
                  {/* Accent Line */}
                  <div
                    style={{
                      height: "3px",
                      background: "linear-gradient(90deg, transparent, #FF6B00, #FFD700, #FF6B00, transparent)",
                    }}
                  />

                  {/* Content */}
                  <div style={{ padding: "36px 28px 24px", textAlign: "center" }}>
                    {/* Logo */}
                    {logoUrl ? (
                      <div
                        style={{
                          width: "96px",
                          height: "96px",
                          margin: "0 auto 20px",
                          borderRadius: "24px",
                          overflow: "hidden",
                          border: "2px solid #27272a",
                          boxShadow: "0 12px 40px rgba(0,0,0,0.5)",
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
                          width: "96px",
                          height: "96px",
                          margin: "0 auto 20px",
                          borderRadius: "24px",
                          background: "#18181b",
                          border: "2px solid #27272a",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          boxShadow: "0 12px 40px rgba(0,0,0,0.5)",
                        }}
                      >
                        <Star style={{ width: "40px", height: "40px", color: "#FFD700", fill: "#FFD700" }} />
                      </div>
                    )}

                    {/* Business Name */}
                    <h1
                      style={{
                        fontSize: "26px",
                        fontWeight: "800",
                        color: "#ffffff",
                        marginBottom: "8px",
                        lineHeight: "1.3",
                      }}
                    >
                      {locationName}
                    </h1>

                    {/* Stars */}
                    <div style={{ display: "flex", justifyContent: "center", gap: "3px", marginBottom: "6px" }}>
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star
                          key={i}
                          style={{ width: "22px", height: "22px", fill: "#FFD700", color: "#FFD700" }}
                        />
                      ))}
                    </div>

                    {/* Tagline */}
                    <p style={{ fontSize: "13px", color: "#52525b", marginBottom: "24px" }}>
                      Your feedback matters
                    </p>

                    {/* QR Section */}
                    <div
                      style={{
                        background: "#18181b",
                        border: "1px solid #27272a",
                        borderRadius: "20px",
                        padding: "20px",
                        marginBottom: "16px",
                      }}
                    >
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "14px",
                          borderRadius: "14px",
                          display: "inline-block",
                        }}
                      >
                        <QRCodeSVG
                          value={reviewLink}
                          size={150}
                          bgColor="#ffffff"
                          fgColor="#FF6B00"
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
                          color: "#FF6B00",
                          fontWeight: "700",
                          fontSize: "14px",
                          marginTop: "14px",
                        }}
                      >
                        📱 Scan to Leave a Review
                      </p>
                    </div>

                    {/* Google Badge */}
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        background: "#18181b",
                        border: "1px solid #27272a",
                        padding: "10px 18px",
                        borderRadius: "100px",
                        color: "#71717a",
                        fontSize: "12px",
                        fontWeight: "500",
                      }}
                    >
                      🔍 Google Reviews
                    </div>
                  </div>

                  {/* NNH Footer */}
                  <div
                    style={{
                      background: "linear-gradient(180deg, #18181b 0%, #09090b 100%)",
                      borderTop: "1px solid #27272a",
                      padding: "18px 28px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "12px",
                    }}
                  >
                    {/* NNH Logo */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={typeof window !== "undefined" ? `${window.location.origin}/nnh-logo.png` : "/nnh-logo.png"}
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
                          color: "#ffffff",
                          lineHeight: "1.2",
                        }}
                      >
                        NNH AI Studio
                      </p>
                      <p
                        style={{
                          fontSize: "11px",
                          color: "#FF6B00",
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
                {/* Download Actions */}
                <div className="space-y-2">
                  <Button
                    onClick={handleDownloadPoster}
                    disabled={isDownloading}
                    className="w-full bg-orange-500 hover:bg-orange-600 h-12 text-base font-semibold"
                  >
                    <Download className="w-5 h-5 mr-2" />
                    {isDownloading ? "Generating..." : "Download PNG"}
                  </Button>
                  <Button onClick={handlePrint} variant="outline" className="w-full h-11">
                    <Printer className="w-4 h-4 mr-2" />
                    Print Poster
                  </Button>
                </div>

                {/* Tips */}
                <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-4">
                  <p className="text-orange-400 text-sm font-semibold mb-2">💡 Pro Tips</p>
                  <ul className="text-zinc-400 text-xs space-y-1.5">
                    <li>• Print on A4 or Letter size</li>
                    <li>• Place near checkout counter</li>
                    <li>• Laminate for durability</li>
                    <li>• Add to receipts or business cards</li>
                  </ul>
                </div>

                {/* NNH Value Prop */}
                <div className="bg-zinc-800/50 border border-zinc-700/50 rounded-xl p-4">
                  <p className="text-zinc-300 text-sm font-semibold mb-1">🚀 Marketing Bonus</p>
                  <p className="text-zinc-500 text-xs">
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
                  copied && "bg-orange-500/20 border-orange-500/50 text-orange-400"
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
                  className="flex-col h-auto py-3 bg-zinc-800/50 border-white/10 hover:bg-green-500/10 hover:border-green-500/30"
                  onClick={() => handleShare("whatsapp")}
                >
                  <MessageCircle className="w-5 h-5 mb-1 text-green-400" />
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
