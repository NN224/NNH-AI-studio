"use client";

import type React from "react";
import { motion } from "framer-motion";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { ArrowRight, Zap, Shield, Clock } from "lucide-react";
import { useTranslations } from "next-intl";

export function CTASection(): React.ReactElement {
  const t = useTranslations("landing");

  const benefits = [
    { icon: Clock, text: t("cta_benefit_1") },
    { icon: Shield, text: t("cta_benefit_2") },
    { icon: Zap, text: t("cta_benefit_3") },
  ];

  return (
    <section className="relative z-10 py-24 overflow-hidden border-t border-border">
      <div className="max-w-4xl mx-auto px-6 relative">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          {/* Badge */}
          <span className="inline-block px-3.5 py-1.5 rounded-full bg-zinc-900 border border-border text-zinc-300 text-xs font-medium mb-6">
            {t("cta_badge")}
          </span>

          {/* Headline */}
          <h2 className="text-3xl md:text-5xl font-semibold text-white tracking-tight mb-4">
            {t("cta_title_line1")}{" "}
            <span className="text-primary">{t("cta_title_line2")}</span>
          </h2>

          {/* Subheadline */}
          <p className="text-zinc-400 max-w-xl mx-auto mb-8 text-sm md:text-base leading-relaxed">
            {t("cta_description")}
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
            <Link
              href="/signup"
              className="h-11 px-7 rounded-full bg-primary hover:bg-primary/90 text-white text-sm font-medium transition-all shadow-[0_0_20px_rgba(255,107,0,0.25)] hover:shadow-[0_0_35px_rgba(255,107,0,0.4)] inline-flex items-center justify-center gap-2"
            >
              <span>{t("hero_cta_start_free")}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
            <Link
              href="/contact"
              className="h-11 px-7 rounded-full bg-zinc-900 border border-border text-zinc-300 hover:text-white hover:border-zinc-700 text-sm font-medium transition-all inline-flex items-center justify-center"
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
                className="flex items-center gap-2 text-xs md:text-sm text-zinc-400"
              >
                <benefit.icon className="w-4 h-4 text-primary shrink-0" />
                <span>{benefit.text}</span>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
