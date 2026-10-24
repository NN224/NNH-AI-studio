"use client";

import type React from "react";
import { ArrowLeft, Share2 } from "lucide-react";

interface ProfileHeaderProps {
  venueName: string;
}

// The top of a Google Maps place page in light mode: a drawn map with the venue's red pin. A drawing
// in Google's own map colours (no map tiles, no API), so it is exempt from the site tokens.
export function ProfileHeader({
  venueName,
}: ProfileHeaderProps): React.JSX.Element {
  return (
    <div className="relative h-[220px] shrink-0 overflow-hidden bg-[#f1f3f4]">
      <svg
        viewBox="0 0 280 220"
        className="absolute inset-0 size-full"
        aria-hidden="true"
      >
        <path
          d="M0 150 C40 140 70 165 110 175 L110 220 L0 220 Z"
          fill="#aadaff"
        />
        <path d="M190 20 h70 v55 h-70 z" fill="#ceead6" />
        <g fill="#e3e5e8">
          <rect x="18" y="18" width="46" height="34" rx="3" />
          <rect x="18" y="64" width="46" height="40" rx="3" />
          <rect x="84" y="18" width="62" height="34" rx="3" />
          <rect x="84" y="64" width="28" height="40" rx="3" />
          <rect x="190" y="96" width="34" height="38" rx="3" />
          <rect x="236" y="96" width="40" height="38" rx="3" />
          <rect x="150" y="150" width="56" height="40" rx="3" />
          <rect x="218" y="150" width="58" height="40" rx="3" />
        </g>
        <g fill="none" stroke="#ffffff" strokeLinecap="round">
          <path d="M0 58 H280" strokeWidth="7" />
          <path d="M74 0 V220" strokeWidth="7" />
          <path d="M120 58 V140 H280" strokeWidth="5" />
          <path d="M180 0 V220" strokeWidth="5" />
        </g>
        <path
          d="M0 118 C70 112 120 130 170 142 S250 150 280 146"
          fill="none"
          stroke="#fde293"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M0 118 C70 112 120 130 170 142 S250 150 280 146"
          fill="none"
          stroke="#f9cf68"
          strokeWidth="1"
          strokeLinecap="round"
        />
      </svg>

      {/* The venue's pin and label, as Google draws a selected place */}
      <div className="absolute start-1/2 top-[92px] -translate-x-1/2 rtl:translate-x-1/2 flex flex-col items-center">
        <svg
          viewBox="0 0 24 34"
          className="h-9 w-7 drop-shadow-[0_2px_2px_rgba(0,0,0,0.25)]"
          aria-hidden="true"
        >
          <path
            d="M12 0C5.4 0 0 5.3 0 11.9 0 20.8 12 34 12 34s12-13.2 12-22.1C24 5.3 18.6 0 12 0z"
            fill="#ea4335"
          />
          <circle cx="12" cy="12" r="4.3" fill="#a50e0e" />
        </svg>
        <span
          className="mt-0.5 max-w-[150px] truncate text-[11px] font-semibold text-[#b31412]"
          style={{ textShadow: "0 0 3px #fff, 0 0 3px #fff, 0 0 3px #fff" }}
        >
          {venueName}
        </span>
      </div>

      {/* Google Maps top controls */}
      <div className="absolute top-8 inset-x-2.5 z-10 flex items-center justify-between">
        <div className="flex size-7 items-center justify-center rounded-full bg-white text-[#1f1f1f] shadow-[0_1px_3px_rgba(0,0,0,0.25)]">
          <ArrowLeft className="size-3.5 rtl:rotate-180" />
        </div>
        <div className="flex size-7 items-center justify-center rounded-full bg-white text-[#1f1f1f] shadow-[0_1px_3px_rgba(0,0,0,0.25)]">
          <Share2 className="size-3.5" />
        </div>
      </div>
    </div>
  );
}
