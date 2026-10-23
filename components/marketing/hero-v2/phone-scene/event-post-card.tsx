"use client";

import type React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles } from "lucide-react";

interface EventPostCardProps {
  visible: boolean;
  shouldReduceMotion: boolean;
  postLabel: string;
  venueName: string;
  time: string;
}

// Floating Glass Card: Event post published (end side lower, hidden below md)
export function EventPostCard({
  visible,
  shouldReduceMotion,
  postLabel,
  venueName,
  time,
}: EventPostCardProps): React.JSX.Element {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.88, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.88, y: 16 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          className="hidden md:block absolute top-[420px] -end-40 lg:-end-48 z-40 w-[210px]"
        >
          <motion.div
            animate={
              shouldReduceMotion ? undefined : { y: [-2, 2, -2] }
            }
            transition={{
              duration: 6,
              repeat: Number.POSITIVE_INFINITY,
              ease: "easeInOut",
              delay: 2,
            }}
            className="rounded-2xl border border-white/10 bg-white/[0.06] backdrop-blur-xl p-3 shadow-2xl shadow-black/50 flex items-center gap-2.5"
          >
            <div className="w-7 h-7 rounded-lg bg-[#FF6B00]/15 border border-[#FF6B00]/25 flex items-center justify-center text-[#FF6B00] shrink-0">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-medium text-zinc-100 truncate">
                {postLabel}
              </p>
              <p className="text-[10px] text-zinc-400 mt-0.5 truncate">
                {venueName} · {time}
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
