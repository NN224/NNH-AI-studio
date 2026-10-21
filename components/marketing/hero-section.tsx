"use client";

import type React from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { motion } from "framer-motion";
import { PlayCircle, ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { DemoDashboard } from "./demo/demo-dashboard";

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

      {/* Interactive Demo Dashboard */}
      <motion.div
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.6, delay: 0.5 }}
        className="max-w-4xl mx-auto"
      >
        <DemoDashboard />
      </motion.div>
    </section>
  );
}
