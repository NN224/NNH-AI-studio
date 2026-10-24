"use client";

import type React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles } from "lucide-react";

interface UpdatesSectionProps {
  heading: string;
  visible: boolean;
  thumbGradient: string;
  postTitle: string;
  postSchedule: string;
  postButton: string;
  earlierTitle: string;
  earlierWhen: string;
}

export function UpdatesSection({
  heading,
  visible,
  thumbGradient,
  postTitle,
  postSchedule,
  postButton,
  earlierTitle,
  earlierWhen,
}: UpdatesSectionProps): React.JSX.Element {
  return (
    <div className="mt-3.5 pt-3 border-t border-[#e8eaed]">
      <h4 className="text-[12px] font-semibold text-[#1f1f1f] mb-2">
        {heading}
      </h4>

      {/* Event Card (Step 6+) */}
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.4 }}
            className="rounded-xl border border-[#e8eaed] bg-white p-2 flex items-center gap-2.5"
          >
            <div
              className={`w-12 h-12 rounded-lg bg-gradient-to-br ${thumbGradient} to-zinc-900 flex items-center justify-center shrink-0 border border-white/10 relative overflow-hidden`}
            >
              <Sparkles className="w-4 h-4 text-white/80 relative z-10" />
            </div>
            <div className="flex-1 min-w-0">
              <h5 className="text-[11px] font-semibold text-[#1f1f1f] line-clamp-2">
                {postTitle}
              </h5>
              <p className="text-[10px] text-[#5f6368] mt-0.5">
                {postSchedule}
              </p>
            </div>
            <button
              type="button"
              tabIndex={-1}
              className="px-2.5 py-1 rounded-full bg-[#0b57d0] text-white text-[10px] font-medium shrink-0"
            >
              {postButton}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* An earlier post is always there, so the section never looks empty */}
      <div
        className={`flex items-center gap-2.5 rounded-xl border border-[#e8eaed] bg-white p-2 ${visible ? "mt-2" : ""}`}
      >
        <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-[#7a5a3a] via-[#4a3020] to-[#2a1c12]">
          <span className="absolute -top-2 start-1 size-8 rounded-full bg-amber-300/30 blur-md" />
        </div>
        <div className="min-w-0 flex-1">
          <h5 className="line-clamp-2 text-[11px] font-semibold text-[#1f1f1f]">
            {earlierTitle}
          </h5>
          <p className="mt-0.5 text-[10px] text-[#5f6368]">{earlierWhen}</p>
        </div>
      </div>
    </div>
  );
}
