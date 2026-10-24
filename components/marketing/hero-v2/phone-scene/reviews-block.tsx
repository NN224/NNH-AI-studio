"use client";

import type React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Star } from "lucide-react";

interface ReviewsBlockProps {
  heading: string;
  reviewer: string;
  review: string;
  authorTime: string;
  responseLabel: string;
  responseTime: string;
  reply: string;
  step: number;
  shouldReduceMotion: boolean;
}

export function ReviewsBlock({
  heading,
  reviewer,
  review,
  authorTime,
  responseLabel,
  responseTime,
  reply,
  step,
  shouldReduceMotion,
}: ReviewsBlockProps): React.JSX.Element {
  return (
    <div className="mt-3.5 pt-3 border-t border-[#e8eaed]">
      <h4 className="text-[12px] font-semibold text-[#1f1f1f] mb-2">
        {heading}
      </h4>

      {/* Review Card */}
      <AnimatePresence>
        {(step >= 2 || shouldReduceMotion) && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              backgroundColor:
                step === 2
                  ? "rgba(255, 107, 0, 0.08)"
                  : "rgba(255, 255, 255, 1)",
              borderColor:
                step === 2 ? "rgba(255, 107, 0, 0.3)" : "rgba(0, 0, 0, 0.08)",
            }}
            transition={{ duration: 0.4 }}
            className="rounded-xl border p-2.5 transition-colors"
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-amber-600 to-amber-400 text-zinc-950 font-bold text-[10px] flex items-center justify-center shrink-0 shadow-sm">
                {reviewer.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#1f1f1f] truncate">
                    {reviewer}
                  </span>
                  <span className="text-[10px] text-[#5f6368]">
                    {authorTime}
                  </span>
                </div>
                <div className="flex items-center gap-0.5 mt-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className="w-2.5 h-2.5 fill-[#fbbc04] text-[#fbbc04]"
                    />
                  ))}
                </div>
              </div>
            </div>

            <p
              dir="auto"
              className="text-[11px] text-[#3c4043] mt-2 leading-relaxed"
            >
              {review}
            </p>

            {/* Response from the owner (Step 4+) */}
            <AnimatePresence>
              {(step >= 4 || shouldReduceMotion) && (
                <motion.div
                  initial={{
                    opacity: 0,
                    height: 0,
                    marginTop: 0,
                  }}
                  animate={{
                    opacity: 1,
                    height: "auto",
                    marginTop: 8,
                  }}
                  exit={{
                    opacity: 0,
                    height: 0,
                    marginTop: 0,
                  }}
                  transition={{
                    duration: 0.4,
                    ease: "easeOut",
                  }}
                  className="overflow-hidden"
                >
                  <div className="rounded-lg bg-[#f1f3f4] border-s-2 border-[#FF6B00] p-2 ps-2.5">
                    <div className="flex items-center justify-between text-[10px] text-[#5f6368] mb-1">
                      <span className="font-medium text-[#3c4043]">
                        {responseLabel}
                      </span>
                      <span className="text-[#5f6368]">{responseTime}</span>
                    </div>
                    <p
                      dir="auto"
                      className="text-[10px] text-[#3c4043] leading-relaxed font-sans"
                    >
                      {reply}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
