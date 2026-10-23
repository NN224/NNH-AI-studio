"use client";

import type React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Clock } from "lucide-react";

interface HoursChipProps {
  visible: boolean;
  shouldReduceMotion: boolean;
  label: string;
}

// Floating Glass Chip: Ramadan hours synced (end side, hidden below md)
export function HoursChip({
  visible,
  shouldReduceMotion,
  label,
}: HoursChipProps): React.JSX.Element {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.88, x: 20 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          exit={{ opacity: 0, scale: 0.88, x: 20 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          className="hidden md:block absolute top-[230px] -end-28 lg:-end-32 z-40"
        >
          <motion.div
            animate={
              shouldReduceMotion ? undefined : { y: [2, -2, 2] }
            }
            transition={{
              duration: 6,
              repeat: Number.POSITIVE_INFINITY,
              ease: "easeInOut",
              delay: 1,
            }}
            className="rounded-full border border-white/10 bg-white/[0.06] backdrop-blur-xl px-3.5 py-2 shadow-2xl shadow-black/50 flex items-center gap-2"
          >
            <Clock className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
            <span className="text-[11px] font-medium text-zinc-200 whitespace-nowrap">
              {label}
            </span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
