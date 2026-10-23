"use client";

import type React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check } from "lucide-react";

interface DraftingPanelProps {
  visible: boolean;
  shouldReduceMotion: boolean;
  typedReply: string;
  isTyping: boolean;
  isApproved: boolean;
  isButtonPressed: boolean;
  header: string;
  publishedLabel: string;
  approveLabel: string;
}

// Floating Glass Panel: NNH AI Drafting Reply (start side desktop, below mobile)
export function DraftingPanel({
  visible,
  shouldReduceMotion,
  typedReply,
  isTyping,
  isApproved,
  isButtonPressed,
  header,
  publishedLabel,
  approveLabel,
}: DraftingPanelProps): React.JSX.Element {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.88, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.88, y: 16 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          className="absolute top-[636px] inset-x-0 mx-auto md:mx-0 md:top-auto md:bottom-28 md:[inset-inline-end:auto] md:[inset-inline-start:-13rem] z-40 w-[260px]"
        >
          <motion.div
            animate={
              shouldReduceMotion ? undefined : { y: [-2, 2, -2] }
            }
            transition={{
              duration: 6,
              repeat: Number.POSITIVE_INFINITY,
              ease: "easeInOut",
            }}
            className="rounded-2xl border border-white/10 bg-white/[0.06] backdrop-blur-xl p-3.5 shadow-2xl shadow-black/70"
          >
            <div className="flex items-center justify-between pb-2 border-b border-white/5">
              <div className="flex items-center gap-1.5">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF6B00] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF6B00]" />
                </span>
                <span className="text-[11px] font-medium text-zinc-200">
                  {header}
                </span>
              </div>
            </div>

            <p dir="auto" className="text-[11px] text-zinc-200 mt-2.5 leading-relaxed font-sans min-h-[46px]">
              {typedReply}
              {isTyping && (
                <span className="inline-block w-1 h-3 ms-0.5 bg-[#FF6B00] animate-pulse align-middle" />
              )}
            </p>

            <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-end">
              {isApproved ? (
                <motion.div
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-[10px] font-medium flex items-center gap-1 shadow-sm"
                >
                  <Check className="w-3 h-3" />
                  <span>{publishedLabel}</span>
                </motion.div>
              ) : (
                <motion.div
                  animate={{ scale: isButtonPressed ? 0.92 : 1 }}
                  transition={{ duration: 0.15 }}
                  className="px-2.5 py-1 rounded-lg bg-[#FF6B00] text-zinc-950 text-[10px] font-medium flex items-center gap-1 shadow-sm cursor-default"
                >
                  <span>{approveLabel}</span>
                </motion.div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
