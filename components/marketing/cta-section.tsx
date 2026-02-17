"use client";

import type React from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, Zap, Shield, Clock } from "lucide-react";
import { useTranslations } from "next-intl";

export function CTASection(): React.ReactElement {
  const t = useTranslations("landing");

  const benefits = [
    { icon: Zap, text: t("cta_benefit_1") },
    { icon: Shield, text: t("cta_benefit_2") },
    { icon: Clock, text: t("cta_benefit_3") },
  ];

  return (
    <section className="relative z-10 py-24 overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-t from-primary/10 via-transparent to-transparent" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-primary/20 blur-[150px] rounded-full opacity-30" />

      <div className="max-w-4xl mx-auto px-6 relative">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          {/* Badge */}
          <span className="inline-block px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-medium mb-6">
            {t("cta_badge")}
          </span>

          {/* Headline */}
          <h2 className="text-3xl md:text-5xl font-semibold text-white tracking-tight mb-4">
            {t("cta_title_line1")}
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-orange-300">
              {t("cta_title_line2")}
            </span>
          </h2>

          {/* Subheadline */}
          <p className="text-zinc-400 max-w-lg mx-auto mb-8 text-base">
            {t("cta_description")}
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
            <Link
              href="/signup"
              className="group h-12 px-8 rounded-full bg-primary hover:bg-primary/90 text-white text-sm font-medium transition-all shadow-[0_0_30px_rgba(255,107,0,0.4)] hover:shadow-[0_0_50px_rgba(255,107,0,0.5)] inline-flex items-center justify-center gap-2"
            >
              {t("start_free_trial")}
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <Link
              href="/contact"
              className="h-12 px-8 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700 text-sm font-medium transition-all inline-flex items-center justify-center"
            >
              {t("cta_talk_to_sales")}
            </Link>
          </div>

          {/* Benefits Row */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="flex flex-wrap items-center justify-center gap-6"
          >
            {benefits.map((benefit) => (
              <div
                key={benefit.text}
                className="flex items-center gap-2 text-sm text-zinc-400"
              >
                <benefit.icon className="w-4 h-4 text-primary" />
                {benefit.text}
              </div>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
