"use client";

import type React from "react";
import { Camera, ArrowLeft, Share2 } from "lucide-react";

interface ProfileHeaderProps {
  headerGradient: string;
  photosCount: string;
}

// Header photo area (220px tall, built with CSS warm gradients & golden bokeh)
export function ProfileHeader({
  headerGradient,
  photosCount,
}: ProfileHeaderProps): React.JSX.Element {
  return (
    <div className={`h-[220px] shrink-0 relative overflow-hidden bg-gradient-to-b ${headerGradient} to-[#121316] transition-colors duration-700`}>
      {/* Blurred golden bokeh circles */}
      <div
        aria-hidden="true"
        className="absolute -top-4 -start-4 w-32 h-32 rounded-full bg-amber-500/25 blur-2xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute top-12 end-2 w-28 h-28 rounded-full bg-orange-600/20 blur-xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-6 start-10 w-20 h-20 rounded-full bg-yellow-400/20 blur-lg pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute top-20 start-24 w-14 h-14 rounded-full bg-amber-300/15 blur-md pointer-events-none"
      />

      {/* Google Maps Header Navigation Bar */}
      <div className="absolute top-8 inset-x-2.5 flex items-center justify-between z-10">
        <div className="w-7 h-7 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center text-white/90 border border-white/10">
          <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-7 h-7 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center text-white/90 border border-white/10">
            <Share2 className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>

      {/* Photos Count Chip */}
      <div className="absolute bottom-2.5 end-2.5 bg-black/65 backdrop-blur-md px-2 py-0.5 rounded text-[10px] text-white/90 flex items-center gap-1 border border-white/10">
        <Camera className="w-3 h-3 text-white/80" />
        <span>{photosCount}</span>
      </div>
    </div>
  );
}
