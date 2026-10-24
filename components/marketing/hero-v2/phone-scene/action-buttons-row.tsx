"use client";

import type React from "react";
import { Navigation, Phone, Bookmark, Share2 } from "lucide-react";

interface ActionButtonsRowProps {
  directionsLabel: string;
  callLabel: string;
  saveLabel: string;
  shareLabel: string;
}

export function ActionButtonsRow({
  directionsLabel,
  callLabel,
  saveLabel,
  shareLabel,
}: ActionButtonsRowProps): React.JSX.Element {
  return (
    <div className="grid grid-cols-4 gap-2 my-3 py-2 border-y border-[#e8eaed]">
      {/* Directions */}
      <div className="flex flex-col items-center">
        <div className="w-8 h-8 rounded-full bg-[#0b57d0] text-white flex items-center justify-center shadow-sm">
          <Navigation className="w-4 h-4 fill-current" />
        </div>
        <span className="text-[10px] text-[#0b57d0] font-medium mt-1">
          {directionsLabel}
        </span>
      </div>

      {/* Call */}
      <div className="flex flex-col items-center">
        <div className="w-8 h-8 rounded-full bg-[#d3e3fd] text-[#0b57d0] flex items-center justify-center">
          <Phone className="w-3.5 h-3.5 fill-current" />
        </div>
        <span className="text-[10px] text-[#0b57d0] font-medium mt-1">
          {callLabel}
        </span>
      </div>

      {/* Save */}
      <div className="flex flex-col items-center">
        <div className="w-8 h-8 rounded-full bg-[#d3e3fd] text-[#0b57d0] flex items-center justify-center">
          <Bookmark className="w-3.5 h-3.5" />
        </div>
        <span className="text-[10px] text-[#0b57d0] font-medium mt-1">
          {saveLabel}
        </span>
      </div>

      {/* Share */}
      <div className="flex flex-col items-center">
        <div className="w-8 h-8 rounded-full bg-[#d3e3fd] text-[#0b57d0] flex items-center justify-center">
          <Share2 className="w-3.5 h-3.5" />
        </div>
        <span className="text-[10px] text-[#0b57d0] font-medium mt-1">
          {shareLabel}
        </span>
      </div>
    </div>
  );
}
