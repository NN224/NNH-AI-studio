"use client";

import type React from "react";

interface PhoneFrameProps {
  children: React.ReactNode;
}

export function PhoneFrame({ children }: PhoneFrameProps): React.JSX.Element {
  return (
    <div className="w-[300px] h-[620px] rounded-[48px] bg-zinc-950 p-[10px] ring-1 ring-black/10 shadow-[0_30px_80px_-24px_rgba(15,23,42,0.35)] relative select-none">
      {/* Dynamic Island Pill */}
      <div
        aria-hidden="true"
        className="absolute top-2.5 inset-x-0 mx-auto w-20 h-5 bg-black rounded-full z-30 flex items-center justify-between px-2.5 pointer-events-none shadow-sm"
      >
        <div className="w-2.5 h-2.5 rounded-full bg-zinc-900 ring-1 ring-zinc-800" />
        <div className="w-1.5 h-1.5 rounded-full bg-zinc-900" />
      </div>

      {/* Subtle Diagonal Glass Reflection Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 rounded-[38px]"
        style={{
          background:
            "linear-gradient(115deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.02) 40%, transparent 60%)",
        }}
      />

      {/* Inner Phone Screen */}
      <div
        className="w-full h-full rounded-[38px] overflow-hidden relative bg-white text-[#1f1f1f] flex flex-col"
        style={{
          fontFamily:
            "Roboto, -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
        }}
      >
        {children}
      </div>
    </div>
  );
}
