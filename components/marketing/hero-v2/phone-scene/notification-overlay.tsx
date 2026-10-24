"use client";

import type React from "react";
import { motion, AnimatePresence } from "framer-motion";

interface NotificationOverlayProps {
  visible: boolean;
  title: string;
  time: string;
  reviewer: string;
  review: string;
}

// Notification that slides down in step 1
export function NotificationOverlay({
  visible,
  title,
  time,
  reviewer,
  review,
}: NotificationOverlayProps): React.JSX.Element {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -60, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
          className="absolute top-9 inset-x-2 z-30 rounded-2xl bg-white/95 backdrop-blur-xl border border-black/5 p-2.5 shadow-2xl shadow-black/20"
        >
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-[5px] bg-[#FF6B00] text-zinc-950 font-bold text-[9px] flex items-center justify-center shrink-0 shadow-sm">
              N
            </div>
            <div className="flex-1 min-w-0 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#1f1f1f] truncate">
                {title}
              </span>
              <span className="text-[9px] text-[#5f6368] ms-1 shrink-0">
                {time}
              </span>
            </div>
          </div>
          <p
            dir="auto"
            className="text-[10px] text-[#3c4043] mt-1 truncate ps-7"
          >
            {reviewer}: {review}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
