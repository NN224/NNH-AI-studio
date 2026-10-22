"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import {
  Star,
  Navigation,
  Phone,
  Bookmark,
  Share2,
  Clock,
  Check,
  Sparkles,
  Camera,
  ArrowLeft,
} from "lucide-react";

// One loop per venue, so restaurants, cafés, salons and night clubs each see themselves.
const VENUES = [
  { key: "restaurant", rating: 4.6, count: 1284, header: "from-[#3b1a0a] via-[#24120a]", thumb: "from-orange-600 via-red-700" },
  { key: "cafe", rating: 4.8, count: 412, header: "from-[#2e2116] via-[#1d1610]", thumb: "from-amber-700 via-stone-700" },
  { key: "salon", rating: 4.9, count: 236, header: "from-[#3a1a2a] via-[#24121b]", thumb: "from-rose-500 via-pink-800" },
  { key: "nightclub", rating: 4.5, count: 867, header: "from-[#1d1340] via-[#130d29]", thumb: "from-violet-600 via-indigo-800" },
] as const;

export function PhoneScene(): React.JSX.Element {
  const t = useTranslations("landing_v2.scene");
  const shouldReduceMotion = useReducedMotion();
  const [venueIndex, setVenueIndex] = useState(0);
  const venue = VENUES[venueIndex] ?? VENUES[0];
  const tv = (key: string): string => t(`venues.${venue.key}.${key}`);
  const reply = tv("reply");

  const [step, setStep] = useState<number>(shouldReduceMotion ? 6 : 1);
  const [replyProgress, setReplyProgress] = useState<number>(
    shouldReduceMotion ? reply.length : 0
  );
  const [isApproved, setIsApproved] = useState<boolean>(
    Boolean(shouldReduceMotion)
  );
  const [isButtonPressed, setIsButtonPressed] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false);

  useEffect(() => {
    if (shouldReduceMotion) {
      setStep(6);
      setReplyProgress(reply.length);
      setIsApproved(true);
      return;
    }

    let isMounted = true;
    const timers: NodeJS.Timeout[] = [];

    const runLoop = () => {
      if (!isMounted) return;

      // step 1 (0s): Notification slides down
      setStep(1);
      setReplyProgress(0);
      setIsApproved(false);
      setIsButtonPressed(false);
      setIsResetting(false);

      // step 2 (2.8s): Review card appears with soft highlight
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setStep(2);
        }, 2800)
      );

      // step 3 (4.8s): Floating drafting panel enters outside phone
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setStep(3);
        }, 4800)
      );

      // step 3: Reply text types out gradually between 4.9s and 7.1s
      const typingStart = 4900;
      const typingDuration = 2200;
      const typingTicks = 28;
      for (let i = 1; i <= typingTicks; i++) {
        timers.push(
          setTimeout(() => {
            if (!isMounted) return;
            const progress = Math.round((i / typingTicks) * reply.length);
            setReplyProgress(progress);
          }, typingStart + (i * typingDuration) / typingTicks)
        );
      }

      // step 3: Approve button press animation at 7.4s
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setIsButtonPressed(true);
        }, 7400)
      );

      // step 3: Approve turns into green "Published" check at 7.7s
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setIsApproved(true);
          setIsButtonPressed(false);
        }, 7700)
      );

      // step 4 (8.5s): Response from owner block slides in under review
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setStep(4);
        }, 8500)
      );

      // step 5 (10.5s): Ramadan hours synced chip + hours update to 3 AM
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setStep(5);
        }, 10500)
      );

      // step 6 (12.5s): Event post published card + Updates section card
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setStep(6);
        }, 12500)
      );

      // step 7 (14.5s): Hold 2.5s
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setStep(7);
        }, 14500)
      );

      // step 7 reset fade: soft fade out at 16.1s
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setIsResetting(true);
        }, 16100)
      );

      // next venue at 16.6s; changing venueIndex re-runs this effect
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setVenueIndex((i) => (i + 1) % VENUES.length);
        }, 16600)
      );
    };

    runLoop();

    return () => {
      isMounted = false;
      timers.forEach((t) => clearTimeout(t));
    };
  }, [shouldReduceMotion, venueIndex, reply.length]);

  const getScrollY = (currentStep: number): number => {
    switch (currentStep) {
      case 1:
        return 0;
      case 2:
      case 3:
        return -55;
      case 4:
      case 5:
        return -95;
      case 6:
      case 7:
        return -155;
      default:
        return 0;
    }
  };

  const typedReply = shouldReduceMotion
    ? reply
    : step < 3
      ? ""
      : step > 3
        ? reply
        : reply.slice(0, replyProgress);

  const isTyping =
    step === 3 && replyProgress < reply.length && !shouldReduceMotion;

  return (
    <div className="w-full flex flex-col items-center justify-center">
      <div className="relative w-full max-w-[560px] h-[640px] flex items-center justify-center select-none">
        {/* Soft orange radial glow behind the phone */}
        <div
          aria-hidden="true"
          className="absolute w-[420px] h-[420px] rounded-full bg-[#FF6B00]/20 blur-3xl pointer-events-none -z-10"
        />

        {/* Faint dotted grid that fades out at the edges */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none -z-10"
          style={{
            backgroundImage:
              "radial-gradient(circle, rgba(255, 255, 255, 0.12) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
            maskImage:
              "radial-gradient(circle at center, black 35%, transparent 75%)",
            WebkitMaskImage:
              "radial-gradient(circle at center, black 35%, transparent 75%)",
          }}
        />

        {/* Scene wrapper scaled on mobile */}
        <div className="relative scale-[0.82] md:scale-100 origin-center transition-transform duration-300">
          {/* Floating Glass Panel: NNH AI Drafting Reply (start side desktop, below mobile) */}
          <AnimatePresence>
            {(step === 3 || step === 4 || shouldReduceMotion) && (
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
                        {t("drafting_header")}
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
                        <span>{t("btn_published")}</span>
                      </motion.div>
                    ) : (
                      <motion.div
                        animate={{ scale: isButtonPressed ? 0.92 : 1 }}
                        transition={{ duration: 0.15 }}
                        className="px-2.5 py-1 rounded-lg bg-[#FF6B00] text-zinc-950 text-[10px] font-medium flex items-center gap-1 shadow-sm cursor-default"
                      >
                        <span>{t("btn_approve")}</span>
                      </motion.div>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Floating Glass Chip: Ramadan hours synced (end side, hidden below md) */}
          <AnimatePresence>
            {(step >= 5 || shouldReduceMotion) && (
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
                    {tv("chip_hours")}
                  </span>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Floating Glass Card: Event post published (end side lower, hidden below md) */}
          <AnimatePresence>
            {(step >= 6 || shouldReduceMotion) && (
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
                      {tv("post_label")}
                    </p>
                    <p className="text-[10px] text-zinc-400 mt-0.5 truncate">
                      {tv("name")} · {t("notif_time")}
                    </p>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* The Phone Container */}
          <div className="w-[300px] h-[620px] rounded-[48px] bg-zinc-950 p-[10px] ring-1 ring-white/10 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.8)] relative select-none">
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
              className="w-full h-full rounded-[38px] overflow-hidden relative bg-[#121316] text-white flex flex-col"
              style={{
                fontFamily:
                  "Roboto, -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
              }}
            >
              {/* Notification Overlay: Slides down in step 1 */}
              <AnimatePresence>
                {step === 1 && !shouldReduceMotion && (
                  <motion.div
                    initial={{ y: -60, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -60, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    className="absolute top-9 inset-x-2 z-30 rounded-2xl bg-zinc-900/95 backdrop-blur-xl border border-white/10 p-2.5 shadow-2xl shadow-black/80"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-[5px] bg-[#FF6B00] text-zinc-950 font-bold text-[9px] flex items-center justify-center shrink-0 shadow-sm">
                        N
                      </div>
                      <div className="flex-1 min-w-0 flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-zinc-100 truncate">
                          {t("notif_title")}
                        </span>
                        <span className="text-[9px] text-zinc-500 ms-1 shrink-0">
                          {t("notif_time")}
                        </span>
                      </div>
                    </div>
                    <p dir="auto" className="text-[10px] text-zinc-300 mt-1 truncate ps-7">
                      {tv("reviewer")}: {tv("review")}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Scrollable Screen Content */}
              <motion.div
                animate={{ opacity: isResetting ? 0.25 : 1 }}
                transition={{ duration: 0.35 }}
                className="w-full h-full flex flex-col"
              >
                <motion.div
                  className="flex flex-col"
                  animate={
                    shouldReduceMotion
                      ? { y: -115 }
                      : { y: getScrollY(step) }
                  }
                  transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                >
                  {/* Header Photo Area (220px tall, built with CSS warm gradients & golden bokeh) */}
                  <div className={`h-[220px] shrink-0 relative overflow-hidden bg-gradient-to-b ${venue.header} to-[#121316] transition-colors duration-700`}>
                    {/* Blurred golden bokeh circles */}
                    <div
                      aria-hidden="true"
                      className="absolute -top-4 -start-4 w-32 h-32 rounded-full bg-amber-500/25 blur-2xl pointer-events-none"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute top-12 end-2 w-28 h-28 rounded-full bg-orange-600/20 blur-xl pointer-events-none"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute bottom-6 start-10 w-20 h-20 rounded-full bg-yellow-400/20 blur-lg pointer-events-none"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute top-20 start-24 w-14 h-14 rounded-full bg-amber-300/15 blur-md pointer-events-none"
                    />

                    {/* Google Maps Header Navigation Bar */}
                    <div className="absolute top-8 inset-x-2.5 flex items-center justify-between z-10">
                      <div className="w-7 h-7 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center text-white/90 border border-white/10">
                        <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-7 h-7 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center text-white/90 border border-white/10">
                          <Share2 className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    </div>

                    {/* Photos Count Chip */}
                    <div className="absolute bottom-2.5 end-2.5 bg-black/65 backdrop-blur-md px-2 py-0.5 rounded text-[10px] text-white/90 flex items-center gap-1 border border-white/10">
                      <Camera className="w-3 h-3 text-white/80" />
                      <span>{tv("photos_count")}</span>
                    </div>
                  </div>

                  {/* Google Maps Place Sheet Content */}
                  <div className="bg-[#18191b] rounded-t-[24px] -mt-4 px-3.5 pt-2.5 pb-6 text-start flex flex-col relative z-10 border-t border-white/5">
                    {/* Sheet drag pill */}
                    <div className="w-9 h-1 bg-white/20 rounded-full mx-auto mb-2" />

                    {/* Place Name */}
                    <h3 className="text-[15px] font-semibold text-white/95 leading-tight tracking-tight">
                      {tv("name")}
                    </h3>

                    {/* Rating & Reviews Count */}
                    <div className="flex items-center gap-1 text-[11px] text-zinc-400 mt-1">
                      <span className="font-medium text-white/90">{venue.rating.toFixed(1)}</span>
                      <div className="flex items-center">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className="w-2.5 h-2.5 fill-amber-400 text-amber-400"
                          />
                        ))}
                      </div>
                      <span>({venue.count.toLocaleString("en")})</span>
                    </div>

                    {/* Category Line */}
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      {tv("category_line")}
                    </p>

                    {/* Action Buttons Row */}
                    <div className="grid grid-cols-4 gap-2 my-3 py-2 border-y border-white/5">
                      {/* Directions */}
                      <div className="flex flex-col items-center">
                        <div className="w-8 h-8 rounded-full bg-[#8ab4f8] text-[#131314] flex items-center justify-center shadow-sm">
                          <Navigation className="w-4 h-4 fill-current" />
                        </div>
                        <span className="text-[10px] text-[#8ab4f8] font-medium mt-1">
                          {t("action_directions")}
                        </span>
                      </div>

                      {/* Call */}
                      <div className="flex flex-col items-center">
                        <div className="w-8 h-8 rounded-full bg-[#28292c] text-[#8ab4f8] ring-1 ring-white/5 flex items-center justify-center">
                          <Phone className="w-3.5 h-3.5 fill-current" />
                        </div>
                        <span className="text-[10px] text-[#8ab4f8] font-medium mt-1">
                          {t("action_call")}
                        </span>
                      </div>

                      {/* Save */}
                      <div className="flex flex-col items-center">
                        <div className="w-8 h-8 rounded-full bg-[#28292c] text-[#8ab4f8] ring-1 ring-white/5 flex items-center justify-center">
                          <Bookmark className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[10px] text-[#8ab4f8] font-medium mt-1">
                          {t("action_save")}
                        </span>
                      </div>

                      {/* Share */}
                      <div className="flex flex-col items-center">
                        <div className="w-8 h-8 rounded-full bg-[#28292c] text-[#8ab4f8] ring-1 ring-white/5 flex items-center justify-center">
                          <Share2 className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[10px] text-[#8ab4f8] font-medium mt-1">
                          {t("action_share")}
                        </span>
                      </div>
                    </div>

                    {/* Hours Line with animated update */}
                    <div className="flex items-center gap-1.5 text-[11px] text-zinc-300">
                      <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span className="text-[#81c995] font-medium">
                        {t("status_open")}
                      </span>
                      <span className="text-zinc-500">·</span>
                      <span className="relative inline-block text-zinc-300">
                        {step >= 5 ? tv("hours_updated") : tv("hours_regular")}
                        {step === 5 && (
                          <motion.span
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: 0.4 }}
                            className="absolute -bottom-0.5 inset-x-0 h-0.5 bg-[#FF6B00] rounded-full origin-start"
                          />
                        )}
                      </span>
                    </div>

                    {/* Reviews Section */}
                    <div className="mt-3.5 pt-3 border-t border-white/10">
                      <h4 className="text-[12px] font-semibold text-zinc-200 mb-2">
                        {t("section_reviews")}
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
                                  : "rgba(255, 255, 255, 0.02)",
                              borderColor:
                                step === 2
                                  ? "rgba(255, 107, 0, 0.3)"
                                  : "rgba(255, 255, 255, 0.06)",
                            }}
                            transition={{ duration: 0.4 }}
                            className="rounded-xl border p-2.5 transition-colors"
                          >
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-amber-600 to-amber-400 text-zinc-950 font-bold text-[10px] flex items-center justify-center shrink-0 shadow-sm">
                                {tv("reviewer").charAt(0)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                  <span className="text-[11px] font-medium text-zinc-200 truncate">
                                    {tv("reviewer")}
                                  </span>
                                  <span className="text-[10px] text-zinc-500">
                                    {t("author_time")}
                                  </span>
                                </div>
                                <div className="flex items-center gap-0.5 mt-0.5">
                                  {[...Array(5)].map((_, i) => (
                                    <Star
                                      key={i}
                                      className="w-2.5 h-2.5 fill-amber-400 text-amber-400"
                                    />
                                  ))}
                                </div>
                              </div>
                            </div>

                            <p dir="auto" className="text-[11px] text-zinc-300 mt-2 leading-relaxed">
                              {tv("review")}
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
                                  <div className="rounded-lg bg-zinc-900/80 border-s-2 border-[#FF6B00] p-2 ps-2.5">
                                    <div className="flex items-center justify-between text-[10px] text-zinc-400 mb-1">
                                      <span className="font-medium text-zinc-300">
                                        {t("response_from_owner")}
                                      </span>
                                      <span className="text-zinc-500">
                                        {t("response_time")}
                                      </span>
                                    </div>
                                    <p dir="auto" className="text-[10px] text-zinc-300 leading-relaxed font-sans">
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

                    {/* Updates from the Owner Section */}
                    <div className="mt-3.5 pt-3 border-t border-white/10">
                      <h4 className="text-[12px] font-semibold text-zinc-200 mb-2">
                        {t("section_updates")}
                      </h4>

                      {/* Event Card (Step 6+) */}
                      <AnimatePresence>
                        {(step >= 6 || shouldReduceMotion) && (
                          <motion.div
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 12 }}
                            transition={{ duration: 0.4 }}
                            className="rounded-xl border border-white/10 bg-white/[0.03] p-2 flex items-center gap-2.5"
                          >
                            <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${venue.thumb} to-zinc-900 flex items-center justify-center shrink-0 border border-white/10 relative overflow-hidden`}>
                              <Sparkles className="w-4 h-4 text-white/80 relative z-10" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h5 className="text-[11px] font-semibold text-zinc-100 line-clamp-2">
                                {tv("post_title")}
                              </h5>
                              <p className="text-[10px] text-zinc-400 mt-0.5">
                                {tv("post_schedule")}
                              </p>
                            </div>
                            <button
                              type="button"
                              tabIndex={-1}
                              className="px-2.5 py-1 rounded-full bg-[#8ab4f8] text-zinc-950 text-[10px] font-medium shrink-0"
                            >
                              {tv("post_button")}
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Tiny caption under the scene */}
      <p className="mt-4 text-center text-xs text-zinc-500 font-normal tracking-wide">
        {t("caption")}
      </p>
    </div>
  );
}
