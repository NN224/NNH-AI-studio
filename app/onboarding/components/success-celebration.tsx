"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PartyPopper,
  Rocket,
  Check,
  ArrowRight,
  Sparkles,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface SuccessCelebrationProps {
  locationsCount: number;
  reviewsCount: number;
  mediaCount: number;
  onContinue: () => void;
  isRedirecting?: boolean;
}

// Confetti particle component
function ConfettiParticle({
  delay,
  duration,
  x,
  color,
}: {
  delay: number;
  duration: number;
  x: number;
  color: string;
}): React.ReactElement {
  return (
    <motion.div
      initial={{ y: -20, x, opacity: 1, rotate: 0 }}
      animate={{
        y: "100vh",
        opacity: [1, 1, 0],
        rotate: 360 * (Math.random() > 0.5 ? 1 : -1),
      }}
      transition={{
        duration,
        delay,
        ease: "linear",
      }}
      className={cn("absolute top-0 w-2 h-2 rounded-sm", color)}
      style={{ left: `${x}%` }}
    />
  );
}

// Generate confetti particles
function Confetti(): React.ReactElement {
  const colors = [
    "bg-primary",
    "bg-orange-500",
    "bg-yellow-500",
    "bg-emerald-500",
    "bg-purple-500",
    "bg-pink-500",
  ];

  const particles = Array.from({ length: 50 }, (_, i) => ({
    id: i,
    delay: Math.random() * 0.5,
    duration: 2 + Math.random() * 2,
    x: Math.random() * 100,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
      {particles.map((particle) => (
        <ConfettiParticle key={particle.id} {...particle} />
      ))}
    </div>
  );
}

// Floating stars animation
function FloatingStars(): React.ReactElement {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {[...Array(8)].map((_, i) => (
        <motion.div
          key={i}
          initial={{
            x: `${10 + i * 12}%`,
            y: "110%",
            opacity: 0,
            scale: 0,
          }}
          animate={{
            y: "-10%",
            opacity: [0, 1, 1, 0],
            scale: [0, 1, 1.2, 0],
            rotate: [0, 180, 360],
          }}
          transition={{
            duration: 3,
            delay: i * 0.2,
            repeat: Infinity,
            repeatDelay: 2,
          }}
          className="absolute"
        >
          <Star
            className={cn(
              "w-6 h-6",
              i % 3 === 0
                ? "text-yellow-500"
                : i % 3 === 1
                  ? "text-primary"
                  : "text-purple-500",
            )}
            fill="currentColor"
          />
        </motion.div>
      ))}
    </div>
  );
}

export function SuccessCelebration({
  locationsCount,
  reviewsCount,
  mediaCount,
  onContinue,
  isRedirecting = false,
}: SuccessCelebrationProps): React.ReactElement {
  const t = useTranslations("onboarding");
  const [showConfetti, setShowConfetti] = useState(true);

  // Stop confetti after animation
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowConfetti(false);
    }, 4000);
    return (): void => {
      clearTimeout(timer);
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="relative min-h-[60vh] flex flex-col items-center justify-center text-center px-4"
    >
      {/* Confetti effect */}
      <AnimatePresence>{showConfetti && <Confetti />}</AnimatePresence>

      {/* Floating stars */}
      <FloatingStars />

      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.1, 0.2, 0.1],
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-emerald-500/30 rounded-full blur-[100px]"
        />
      </div>

      {/* Main content */}
      <div className="relative z-10 space-y-8">
        {/* Success icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{
            type: "spring" as const,
            stiffness: 200,
            damping: 15,
            delay: 0.2,
          }}
          className="relative"
        >
          <motion.div
            animate={{
              rotate: [0, 10, -10, 0],
            }}
            transition={{
              duration: 1,
              delay: 0.5,
            }}
            className="inline-block"
          >
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-2xl shadow-emerald-500/30">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.5, type: "spring" as const }}
              >
                <PartyPopper className="w-12 h-12 text-white" />
              </motion.div>
            </div>
          </motion.div>

          {/* Sparkle decorations */}
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="absolute -top-2 -right-2"
          >
            <Sparkles className="w-8 h-8 text-yellow-500" />
          </motion.div>
        </motion.div>

        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <h2 className="text-3xl lg:text-4xl font-bold text-white mb-3">
            {t("success_title") || "You're all set!"}
          </h2>
          <p className="text-zinc-400 text-lg max-w-md mx-auto">
            {t("success_subtitle") ||
              "Your business profile is connected and ready to go."}
          </p>
        </motion.div>

        {/* Stats summary */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="flex items-center justify-center gap-6"
        >
          <StatBadge
            value={locationsCount}
            label={t("step_locations")}
            delay={0.9}
          />
          <div className="h-8 w-px bg-zinc-800" />
          <StatBadge
            value={reviewsCount}
            label={t("step_reviews")}
            delay={1.0}
          />
          {mediaCount > 0 && (
            <>
              <div className="h-8 w-px bg-zinc-800" />
              <StatBadge
                value={mediaCount}
                label={t("step_media")}
                delay={1.1}
              />
            </>
          )}
        </motion.div>

        {/* Continue button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2 }}
        >
          <Button
            onClick={onContinue}
            size="lg"
            disabled={isRedirecting}
            className="bg-white hover:bg-zinc-100 text-black font-semibold h-14 px-10 text-base shadow-xl shadow-white/10"
          >
            {isRedirecting ? (
              <>
                <Rocket className="w-5 h-5 mr-2 animate-bounce" />
                {t("success_redirecting") || "Launching Dashboard..."}
              </>
            ) : (
              <>
                <Check className="w-5 h-5 mr-2" />
                {t("success_go_dashboard") || "Go to Dashboard"}
                <ArrowRight className="w-5 h-5 ml-2" />
              </>
            )}
          </Button>
        </motion.div>
      </div>
    </motion.div>
  );
}

// Stat badge component
function StatBadge({
  value,
  label,
  delay,
}: {
  value: number;
  label: string;
  delay: number;
}): React.ReactElement {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay }}
      className="text-center"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: delay + 0.1, type: "spring" as const }}
        className="text-3xl font-bold text-white"
      >
        {value}
      </motion.div>
      <div className="text-xs text-zinc-500 mt-1">{label}</div>
    </motion.div>
  );
}
