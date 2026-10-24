"use client";

import type React from "react";
import { Camera } from "lucide-react";

interface PhotoStripProps {
  headerGradient: string;
  thumbGradient: string;
  photosCount: string;
}

// The row of venue photos under the name on a Google place page. Photos are warm gradients with
// soft light spots, so no real venue's pictures are shown.
export function PhotoStrip({
  headerGradient,
  thumbGradient,
  photosCount,
}: PhotoStripProps): React.JSX.Element {
  const tiles = [
    `${headerGradient} to-[#5a3a24]`,
    `${thumbGradient} to-zinc-900`,
    `from-[#7a5a3a] via-[#4a3020] to-[#2a1c12]`,
  ];
  return (
    <div className="mt-2.5 grid grid-cols-3 gap-1.5">
      {tiles.map((gradient, i) => (
        <div
          key={gradient}
          className={`relative h-16 overflow-hidden rounded-lg bg-gradient-to-br ${gradient}`}
        >
          <span className="absolute -top-2 start-2 size-10 rounded-full bg-amber-300/30 blur-md" />
          <span className="absolute bottom-1 end-3 size-6 rounded-full bg-yellow-200/25 blur-sm" />
          {i === 0 ? (
            <span className="absolute bottom-1 start-1 flex items-center gap-1 rounded bg-black/60 px-1.5 py-0.5 text-[9px] text-white">
              <Camera className="size-2.5" />
              {photosCount}
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}
