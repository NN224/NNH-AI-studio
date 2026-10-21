"use client";

import type React from "react";
import { motion } from "framer-motion";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import {
  MessageSquare,
  Megaphone,
  Clock,
  Camera,
  BarChart3,
  ShieldCheck,
  Bot,
  Check,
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
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

export function FeatureGrid(): React.ReactElement {
  const t = useTranslations("landing");

  return (
    <section
      id="features"
      className="max-w-6xl mx-auto px-6 py-20 relative z-10"
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="mb-12 flex flex-col md:flex-row md:items-end md:justify-between gap-4"
      >
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-zinc-900 border border-border text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-4">
            {t("features_badge")}
          </span>
          <h2 className="text-3xl md:text-4xl font-semibold text-white tracking-tight mb-3">
            {t("features_title")}{" "}
            <span className="text-primary">
              {t("features_title_highlight")}
            </span>
          </h2>
          <p className="text-zinc-400 max-w-xl text-sm md:text-base">
            {t("features_description")}
          </p>
        </div>
        <Link
          href="/features"
          className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors group self-start md:self-end"
        >
          <span>{t("features_view_all")}</span>
          <ArrowRight className="w-4 h-4 rtl:rotate-180 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform" />
        </Link>
      </motion.div>

      {/* Feature Cards Grid */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {/* Card 1: Reviews + AI Replies (Spans 2 cols on lg) */}
        <motion.div
          variants={fadeInUp}
          className="lg:col-span-2 rounded-2xl bg-zinc-900/30 border border-border p-6 sm:p-8 relative overflow-hidden text-start hover:border-zinc-700 transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-zinc-900 border border-border flex items-center justify-center mb-4 text-primary">
            <MessageSquare className="w-5 h-5" />
          </div>
          <h3 className="text-xl font-medium text-white mb-2">
            {t("feature_reviews_title")}
          </h3>
          <p className="text-sm text-zinc-400 leading-relaxed mb-6 max-w-2xl">
            {t("feature_reviews_desc")}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border/60">
            <div className="flex items-center gap-2 text-xs text-zinc-300">
              <Check className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>{t("feature_reviews_f1")}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-zinc-300">
              <Check className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>{t("feature_reviews_f2")}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-zinc-300">
              <Check className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>{t("feature_reviews_f3")}</span>
            </div>
          </div>
        </motion.div>

        {/* Card 2: Google Posts & Offers */}
        <motion.div
          variants={fadeInUp}
          className="rounded-2xl bg-zinc-900/30 border border-border p-6 sm:p-8 relative overflow-hidden text-start hover:border-zinc-700 transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-zinc-900 border border-border flex items-center justify-center mb-4 text-primary">
            <Megaphone className="w-5 h-5" />
          </div>
          <h3 className="text-xl font-medium text-white mb-2">
            {t("feature_posts_title")}
          </h3>
          <p className="text-sm text-zinc-400 leading-relaxed mb-4">
            {t("feature_posts_desc")}
          </p>
          <div className="space-y-2 pt-2 border-t border-border/60">
            <div className="flex items-center gap-2 text-xs text-zinc-300">
              <Check className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>{t("feature_posts_f1")}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-zinc-300">
              <Check className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>{t("feature_posts_f2")}</span>
            </div>
          </div>
        </motion.div>

        {/* Card 3: Profile & Hours Editing */}
        <motion.div
          variants={fadeInUp}
          className="rounded-2xl bg-zinc-900/30 border border-border p-6 relative overflow-hidden text-start hover:border-zinc-700 transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-zinc-900 border border-border flex items-center justify-center mb-4 text-primary">
            <Clock className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2">
            {t("feature_profile_title")}
          </h3>
          <p className="text-sm text-zinc-400 leading-relaxed">
            {t("feature_profile_desc")}
          </p>
        </motion.div>

        {/* Card 4: Photo Management */}
        <motion.div
          variants={fadeInUp}
          className="rounded-2xl bg-zinc-900/30 border border-border p-6 relative overflow-hidden text-start hover:border-zinc-700 transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-zinc-900 border border-border flex items-center justify-center mb-4 text-primary">
            <Camera className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2">
            {t("feature_photos_title")}
          </h3>
          <p className="text-sm text-zinc-400 leading-relaxed">
            {t("feature_photos_desc")}
          </p>
        </motion.div>

        {/* Card 5: Performance Insights */}
        <motion.div
          variants={fadeInUp}
          className="rounded-2xl bg-zinc-900/30 border border-border p-6 relative overflow-hidden text-start hover:border-zinc-700 transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-zinc-900 border border-border flex items-center justify-center mb-4 text-primary">
            <BarChart3 className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2">
            {t("feature_insights_title")}
          </h3>
          <p className="text-sm text-zinc-400 leading-relaxed">
            {t("feature_insights_desc")}
          </p>
        </motion.div>

        {/* Card 6: Profile Audit & Fixes */}
        <motion.div
          variants={fadeInUp}
          className="lg:col-span-2 rounded-2xl bg-zinc-900/30 border border-border p-6 sm:p-8 relative overflow-hidden text-start hover:border-zinc-700 transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-zinc-900 border border-border flex items-center justify-center mb-4 text-primary">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="text-xl font-medium text-white mb-2">
            {t("feature_audit_title")}
          </h3>
          <p className="text-sm text-zinc-400 leading-relaxed max-w-2xl">
            {t("feature_audit_desc")}
          </p>
        </motion.div>

        {/* Card 7: Venue AI Assistant */}
        <motion.div
          variants={fadeInUp}
          className="rounded-2xl bg-zinc-900/30 border border-border p-6 sm:p-8 relative overflow-hidden text-start hover:border-zinc-700 transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-zinc-900 border border-border flex items-center justify-center mb-4 text-primary">
            <Bot className="w-5 h-5" />
          </div>
          <h3 className="text-xl font-medium text-white mb-2">
            {t("feature_assistant_title")}
          </h3>
          <p className="text-sm text-zinc-400 leading-relaxed">
            {t("feature_assistant_desc")}
          </p>
        </motion.div>
      </motion.div>
    </section>
  );
}
