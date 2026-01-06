"use client";

import { useRef, useState, useCallback } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toPng } from "html-to-image";
import { Download, Printer, Star, Sparkles } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ReviewPosterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locationName: string;
  placeId?: string | null;
  mapsUri?: string | null;
  logoUrl?: string | null;
}

// Poster Design Options
type PosterStyle = "modern" | "elegant" | "minimal";

const posterStyles: Record<PosterStyle, {
  name: string;
  bg: string;
  accent: string;
  text: string;
  subtext: string;
  qrBg: string;
  qrFg: string;
}> = {
  modern: {
    name: "Modern Dark",
    bg: "bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-900",
    accent: "text-emerald-400",
    text: "text-white",
    subtext: "text-zinc-400",
    qrBg: "#18181b",
    qrFg: "#10b981",
  },
  elegant: {
    name: "Elegant Gold",
    bg: "bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950",
    accent: "text-amber-400",
    text: "text-white",
    subtext: "text-zinc-500",
    qrBg: "#09090b",
    qrFg: "#f59e0b",
  },
  minimal: {
    name: "Clean White",
    bg: "bg-white",
    accent: "text-blue-600",
    text: "text-zinc-900",
    subtext: "text-zinc-500",
    qrBg: "#ffffff",
    qrFg: "#2563eb",
  },
};

export function ReviewPosterDialog({
  open,
  onOpenChange,
  locationName,
  placeId,
  mapsUri,
  logoUrl,
}: ReviewPosterDialogProps) {
  const posterRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [selectedStyle, setSelectedStyle] = useState<PosterStyle>("modern");

  // Generate the review link
  const reviewLink = placeId
    ? `https://search.google.com/local/writereview?placeid=${placeId}`
    : mapsUri;

  const style = posterStyles[selectedStyle];

  const handleDownload = useCallback(async () => {
    if (!posterRef.current) return;

    setIsDownloading(true);
    try {
      const dataUrl = await toPng(posterRef.current, {
        quality: 1,
        pixelRatio: 3, // High resolution for printing
        backgroundColor: selectedStyle === "minimal" ? "#ffffff" : "#18181b",
      });

      // Create download link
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

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Review Poster - ${locationName}</title>
          <style>
            body { margin: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh; }
            @media print { body { margin: 0; } }
          </style>
        </head>
        <body>
          ${posterRef.current.outerHTML}
          <script>window.onload = () => { window.print(); window.close(); }</script>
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
            <DialogTitle className="text-white">Poster Unavailable</DialogTitle>
            <DialogDescription className="text-zinc-400">
              We couldn&apos;t find a review link for this location. Please sync your location data from Google.
            </DialogDescription>
          </DialogHeader>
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
            Review Request Poster
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            Print this poster and display it in your business. Customers can scan to leave a review.
          </DialogDescription>
        </DialogHeader>

        <div className="grid lg:grid-cols-[1fr,auto] gap-6 py-4">
          {/* Poster Preview */}
          <div className="flex justify-center">
            <div
              ref={posterRef}
              className={cn(
                "w-[400px] rounded-2xl overflow-hidden shadow-2xl",
                style.bg
              )}
              style={{ aspectRatio: "3/4" }}
            >
              {/* Poster Content */}
              <div className="h-full flex flex-col p-8">
                {/* Header */}
                <div className="text-center mb-6">
                  {/* Logo */}
                  {logoUrl ? (
                    <div className="w-20 h-20 mx-auto mb-4 rounded-xl overflow-hidden bg-white/10 flex items-center justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={logoUrl}
                        alt={locationName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className={cn(
                      "w-20 h-20 mx-auto mb-4 rounded-xl flex items-center justify-center",
                      selectedStyle === "minimal" ? "bg-zinc-100" : "bg-white/10"
                    )}>
                      <Star className={cn("w-10 h-10", style.accent)} />
                    </div>
                  )}

                  {/* Business Name */}
                  <h1 className={cn("text-2xl font-bold mb-1", style.text)}>
                    {locationName}
                  </h1>
                  <p className={cn("text-sm", style.subtext)}>
                    We value your feedback!
                  </p>
                </div>

                {/* QR Code Section */}
                <div className="flex-1 flex flex-col items-center justify-center">
                  <div className={cn(
                    "p-4 rounded-2xl mb-4",
                    selectedStyle === "minimal" ? "bg-zinc-50 border border-zinc-200" : "bg-white/10"
                  )}>
                    <QRCodeSVG
                      value={reviewLink}
                      size={180}
                      bgColor={style.qrBg}
                      fgColor={style.qrFg}
                      level="H"
                      includeMargin={false}
                    />
                  </div>

                  {/* Call to Action */}
                  <div className="text-center">
                    <p className={cn("text-lg font-semibold mb-1", style.accent)}>
                      Scan to Leave a Review
                    </p>
                    <p className={cn("text-xs", style.subtext)}>
                      Point your phone camera at the QR code
                    </p>
                  </div>

                  {/* Stars decoration */}
                  <div className="flex gap-1 mt-4">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star
                        key={i}
                        className={cn("w-6 h-6 fill-current", style.accent)}
                      />
                    ))}
                  </div>
                </div>

                {/* Footer - Platform Branding */}
                <div className={cn(
                  "mt-6 pt-4 border-t text-center",
                  selectedStyle === "minimal" ? "border-zinc-200" : "border-white/10"
                )}>
                  <p className={cn("text-[10px] uppercase tracking-wider mb-1", style.subtext)}>
                    Powered by
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    {/* NNH Logo - Simple text version */}
                    <div className={cn(
                      "w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold",
                      selectedStyle === "minimal" 
                        ? "bg-emerald-500 text-white" 
                        : "bg-emerald-500/20 text-emerald-400"
                    )}>
                      N
                    </div>
                    <span className={cn("text-sm font-semibold", style.text)}>
                      NNH AI Studio
                    </span>
                  </div>
                  <p className={cn("text-[10px] mt-1", style.subtext)}>
                    nnh.ae
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="space-y-6 lg:w-48">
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
                onClick={handleDownload}
                disabled={isDownloading}
                className="w-full bg-emerald-500 hover:bg-emerald-600"
              >
                <Download className="w-4 h-4 mr-2" />
                {isDownloading ? "Generating..." : "Download PNG"}
              </Button>
              <Button
                onClick={handlePrint}
                variant="outline"
                className="w-full"
              >
                <Printer className="w-4 h-4 mr-2" />
                Print
              </Button>
            </div>

            {/* Tips */}
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
              <p className="text-amber-400 text-xs font-medium mb-1">💡 Tips</p>
              <ul className="text-zinc-400 text-xs space-y-1">
                <li>• Print on A4 or Letter size</li>
                <li>• Display near checkout</li>
                <li>• Laminate for durability</li>
              </ul>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
