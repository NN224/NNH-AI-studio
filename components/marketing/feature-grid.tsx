"use client";

import type React from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  Zap,
  Check,
  MessageSquare,
  Star,
  FolderSync,
  ShieldCheck,
  ArrowUpRight,
  ArrowRight,
} from "lucide-react";
import { useTranslations } from "next-intl";

const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0 },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

export function FeatureGrid(): React.ReactElement {
  const t = useTranslations("landing");
  const tPricing = useTranslations("pricing_page");

  return (
    <section
      id="features"
      className="max-w-6xl mx-auto px-6 py-20 relative z-10"
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="mb-12 flex flex-col md:flex-row md:items-end md:justify-between gap-4"
      >
        <div>
          <h2 className="text-3xl md:text-4xl font-semibold text-white tracking-tight mb-4">
            {t("features_title")}{" "}
            <span className="text-zinc-600">
              {t("features_title_highlight")}
            </span>
          </h2>
          <p className="text-zinc-400 max-w-xl">{t("features_description")}</p>
        </div>
        <Link
          href="/features"
          className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-primary transition-colors group"
        >
          {t("features_view_all")}
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </motion.div>

      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-6 gap-4"
      >
        {/* Main Large Card - Real-time Rank Tracking */}
        <motion.div
          variants={fadeInUp}
          className="md:col-span-4 rounded-2xl bg-[#0A0A0A] border border-zinc-800 p-8 relative overflow-hidden group"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 to-black z-0" />
          <div className="relative z-10 flex flex-col md:flex-row gap-8 h-full">
            <div className="flex-1">
              <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center mb-4 text-primary">
                <Zap className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-medium text-white mb-2 flex items-center">
                <span>{t("feature_rank_title")}</span>
                <span className="ms-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-zinc-800 text-zinc-400 border border-zinc-700/50">
                  {tPricing("coming_soon")}
                </span>
              </h3>
              <p className="text-sm text-zinc-500 leading-relaxed mb-6">
                {t("feature_rank_desc")}
              </p>

              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <Check className="w-3.5 h-3.5 text-primary" />
                  <span>{t("feature_rank_f1")}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <Check className="w-3.5 h-3.5 text-primary" />
                  <span>{t("feature_rank_f2")}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <Check className="w-3.5 h-3.5 text-primary" />
                  <span>{t("feature_rank_f3")}</span>
                </div>
              </div>
            </div>

            {/* Abstract Map UI */}
            <div className="w-full md:w-1/2 h-64 bg-zinc-900 rounded-lg border border-zinc-800 relative overflow-hidden group-hover:border-zinc-700 transition-colors">
              <div
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage: `url("data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMjU1LCAyNTUsIDI1NSwgMC41KSIvPjwvc3ZnPg==")`,
                }}
              />

              {/* Map Pins */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                <div className="relative flex items-center justify-center">
                  <div className="w-24 h-24 rounded-full border border-primary/30 animate-ping absolute" />
                  <div className="w-4 h-4 bg-primary rounded-full shadow-[0_0_15px_#FF6B00] z-10 border-2 border-black" />
                </div>
              </div>

              {/* Random Pins */}
              <div className="absolute top-[30%] left-[20%] w-2 h-2 bg-zinc-600 rounded-full" />
              <div className="absolute top-[60%] left-[75%] w-2 h-2 bg-zinc-600 rounded-full" />
              <div className="absolute top-[20%] right-[30%] w-2 h-2 bg-zinc-600 rounded-full" />

              <div className="absolute bottom-4 left-4 right-4 h-8 bg-zinc-800/80 backdrop-blur rounded flex items-center px-3 gap-2 border border-zinc-700/50">
                <div className="w-2 h-2 bg-green-500 rounded-full" />
                <span className="text-[10px] text-zinc-300 font-mono">
                  {t("feature_rank_status")}
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Vertical Card - Auto-Reply AI */}
        <motion.div
          variants={fadeInUp}
          className="md:col-span-2 rounded-2xl bg-[#0A0A0A] border border-zinc-800 p-6 relative overflow-hidden hover:border-zinc-700 transition-colors group"
        >
          <div className="absolute top-0 right-0 p-6 opacity-0 group-hover:opacity-100 transition-opacity">
            <ArrowUpRight className="w-5 h-5 text-zinc-500" />
          </div>
          <div className="w-10 h-10 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center mb-4 text-zinc-300">
            <MessageSquare className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2">
            {t("feature_ai_title")}
          </h3>
          <p className="text-sm text-zinc-500 mb-8">{t("feature_ai_desc")}</p>

          {/* Chat UI */}
          <div className="space-y-3">
            <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-lg rounded-tl-none ml-0 w-[90%]">
              <div className="flex gap-1 mb-1">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className="w-2.5 h-2.5 text-orange-400 fill-orange-400"
                  />
                ))}
              </div>
              <p className="text-[10px] text-zinc-400">
                {t("feature_ai_review")}
              </p>
            </div>
            <div className="bg-primary/10 border border-primary/20 p-3 rounded-lg rounded-tr-none ml-auto w-[90%] relative">
              <div className="absolute -top-2 right-2 px-1.5 py-0.5 bg-primary text-white text-[8px] rounded uppercase font-bold tracking-wider">
                {t("feature_ai_badge")}
              </div>
              <p className="text-[10px] text-zinc-300">
                {t("feature_ai_response")}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Small Card 1 - Multi-Sync */}
        <motion.div
          variants={fadeInUp}
          className="md:col-span-2 rounded-2xl bg-[#0A0A0A] border border-zinc-800 p-6 relative overflow-hidden hover:border-zinc-700 transition-colors"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded bg-zinc-800 flex items-center justify-center text-zinc-400">
              <FolderSync className="w-4 h-4" />
            </div>
            <h3 className="text-base font-medium text-white">
              {t("feature_sync_title")}
            </h3>
          </div>
          <p className="text-xs text-zinc-500 mb-4">{t("feature_sync_desc")}</p>
          <div className="flex -space-x-2 overflow-hidden">
            {["G", "F", "Y", "B"].map((letter, i) => (
              <div
                key={i}
                className="inline-flex h-6 w-6 rounded-full ring-2 ring-black bg-zinc-800 items-center justify-center text-[10px] font-bold text-zinc-400"
              >
                {letter}
              </div>
            ))}
          </div>
        </motion.div>

        {/* Small Card 2 - Spam Fighting */}
        <motion.div
          variants={fadeInUp}
          className="md:col-span-2 rounded-2xl bg-[#0A0A0A] border border-zinc-800 p-6 relative overflow-hidden hover:border-zinc-700 transition-colors"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded bg-zinc-800 flex items-center justify-center text-zinc-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h3 className="text-base font-medium text-white">
              {t("feature_spam_title")}
            </h3>
          </div>
          <p className="text-xs text-zinc-500">{t("feature_spam_desc")}</p>
        </motion.div>

        {/* Stats Card */}
        <motion.div
          variants={fadeInUp}
          className="md:col-span-2 rounded-2xl bg-gradient-to-br from-zinc-800 to-black border border-zinc-700 p-6 flex flex-col justify-center relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-grid-pattern opacity-10" />
          <div className="relative z-10">
            <div className="text-4xl font-semibold text-white tracking-tighter mb-1">
              3x
            </div>
            <p className="text-xs text-zinc-400">{t("feature_3x_desc")}</p>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
