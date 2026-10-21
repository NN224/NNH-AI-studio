"use client";

import type React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  PlayCircle,
  Star,
  Sparkles,
  Check,
  CheckCircle2,
  ArrowRight,
  Edit3,
} from "lucide-react";
import { useTranslations } from "next-intl";

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export function HeroSection(): React.ReactElement {
  const t = useTranslations("landing");

  return (
    <section className="max-w-6xl mx-auto px-6 text-center pt-32 pb-20 relative z-10">
      {/* UAE Venues Badge */}
      <motion.div
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.5, delay: 0.1 }}
        className="mb-6 inline-flex"
      >
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-900/80 border border-border text-xs text-zinc-300">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
          </span>
          <span>{t("hero_badge")}</span>
        </span>
      </motion.div>

      {/* Headline */}
      <motion.h1
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.5, delay: 0.2 }}
        className="text-4xl sm:text-6xl md:text-7xl font-semibold text-white tracking-tight mb-6 leading-[1.1]"
      >
        {t("hero_title_line1")}{" "}
        <span className="text-primary">{t("hero_title_line2")}</span>
      </motion.h1>

      {/* Subtitle */}
      <motion.p
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.5, delay: 0.3 }}
        className="text-base sm:text-lg md:text-xl text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed font-normal"
      >
        {t("hero_description")}
      </motion.p>

      {/* CTAs */}
      <motion.div
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.5, delay: 0.4 }}
        className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16"
      >
        <Link
          href="/signup"
          className="h-11 px-7 rounded-full bg-primary hover:bg-primary/90 text-white text-sm font-medium transition-all shadow-[0_0_20px_rgba(255,107,0,0.25)] hover:shadow-[0_0_35px_rgba(255,107,0,0.4)] flex items-center gap-2"
        >
          <span>{t("hero_cta_start_free")}</span>
          <ArrowRight className="w-4 h-4 rtl:rotate-180" />
        </Link>
        <a
          href="#how-it-works"
          className="h-11 px-7 rounded-full bg-zinc-900/80 hover:bg-zinc-800 border border-border text-zinc-300 text-sm font-medium transition-all flex items-center gap-2 hover:border-zinc-700"
        >
          <PlayCircle className="w-4 h-4 text-zinc-400" />
          <span>{t("see_how_it_works")}</span>
        </a>
      </motion.div>

      {/* Honest Product Illustration */}
      <motion.div
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.6, delay: 0.5 }}
        className="max-w-3xl mx-auto"
      >
        <div className="rounded-2xl bg-zinc-950/80 border border-border shadow-2xl overflow-hidden text-start">
          {/* Top Bar with Venue context & Example tag */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-zinc-900/50">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide uppercase bg-zinc-800 text-zinc-400 border border-border">
                {t("hero_illustration_badge")}
              </span>
              <span className="text-xs text-zinc-300 font-medium hidden sm:inline">
                {t("hero_illustration_venue")}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{t("hero_illustration_sync")}</span>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Customer Review Card */}
            <div className="p-5 rounded-xl bg-zinc-900/60 border border-border space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-zinc-800 border border-border flex items-center justify-center text-xs font-semibold text-zinc-200">
                    RK
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">
                      {t("hero_review_author")}
                    </div>
                    <div className="text-xs text-zinc-500">
                      {t("hero_review_meta")}
                    </div>
                  </div>
                </div>
                {/* 5 Stars */}
                <div className="flex items-center gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className="w-4 h-4 fill-amber-400 text-amber-400"
                    />
                  ))}
                </div>
              </div>

              {/* Bilingual mixed review text */}
              <p className="text-sm text-zinc-300 leading-relaxed">
                {t("hero_review_text")}
              </p>
            </div>

            {/* AI-Drafted Reply Box */}
            <div className="p-5 rounded-xl bg-zinc-900/40 border border-border space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary/10 border border-primary/20 text-primary font-medium text-[11px]">
                    <Sparkles className="w-3 h-3" />
                    {t("hero_reply_badge")}
                  </span>
                  <span className="text-zinc-500">
                    {t("hero_reply_tone")}
                  </span>
                </div>
                <span className="text-[11px] text-zinc-500">
                  {t("hero_reply_languages")}
                </span>
              </div>

              {/* Draft content */}
              <p className="text-sm text-zinc-200 leading-relaxed bg-zinc-950/60 p-4 rounded-lg border border-border">
                {t("hero_reply_text")}
              </p>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="h-9 px-4 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs font-medium transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{t("hero_reply_approve")}</span>
                  </button>
                  <button
                    type="button"
                    className="h-9 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-border text-zinc-300 text-xs font-medium transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-zinc-400" />
                    <span>{t("hero_reply_edit")}</span>
                  </button>
                </div>
                <span className="text-[11px] text-zinc-500 text-center sm:text-end">
                  {t("hero_reply_note")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
