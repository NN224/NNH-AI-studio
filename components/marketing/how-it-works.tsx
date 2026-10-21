"use client";

import type React from "react";
import { motion } from "framer-motion";
import { Link2, ArrowDownToLine, Sparkles, ArrowRight } from "lucide-react";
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
      staggerChildren: 0.15,
      delayChildren: 0.2,
    },
  },
};

export function HowItWorks(): React.ReactElement {
  const t = useTranslations("landing");

  const steps = [
    {
      number: "01",
      icon: Link2,
      title: t("hiw_step1_title"),
      description: t("hiw_step1_desc"),
    },
    {
      number: "02",
      icon: ArrowDownToLine,
      title: t("hiw_step2_title"),
      description: t("hiw_step2_desc"),
    },
    {
      number: "03",
      icon: Sparkles,
      title: t("hiw_step3_title"),
      description: t("hiw_step3_desc"),
    },
  ];

  return (
    <section id="how-it-works" className="relative z-10 py-24">
      <div className="max-w-6xl mx-auto px-6">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="inline-block px-3 py-1 rounded-full bg-zinc-900 border border-border text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-4">
            {t("hiw_badge")}
          </span>
          <h2 className="text-3xl md:text-4xl font-semibold text-white tracking-tight mb-4">
            {t("hiw_title")}{" "}
            <span className="text-zinc-500">{t("hiw_title_highlight")}</span>
          </h2>
          <p className="text-zinc-400 max-w-xl mx-auto">
            {t("hiw_description")}
          </p>
        </motion.div>

        {/* Steps Grid */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {steps.map((step, index) => (
            <motion.div
              key={step.number}
              variants={fadeInUp}
              className="relative group"
            >
              {/* Connector Arrow (desktop only) */}
              {index < steps.length - 1 && (
                <div
                  className="hidden md:flex absolute top-12 -end-3 translate-x-1/2 rtl:-translate-x-1/2 z-20 items-center justify-center text-zinc-600"
                  aria-hidden="true"
                >
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </div>
              )}

              <div className="relative p-6 rounded-2xl bg-zinc-900/30 border border-border hover:border-zinc-700 transition-all duration-300 h-full text-start">
                {/* Step Number */}
                <div className="absolute -top-3 -end-3 w-8 h-8 rounded-full bg-zinc-900 border border-border flex items-center justify-center">
                  <span className="text-[10px] font-mono text-zinc-400">
                    {step.number}
                  </span>
                </div>

                {/* Icon */}
                <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-border flex items-center justify-center mb-5 text-primary">
                  <step.icon className="w-5 h-5" />
                </div>

                {/* Content */}
                <h3 className="text-lg font-medium text-white mb-2">
                  {step.title}
                </h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  {step.description}
                </p>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Bottom Setup Time Note */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="text-center mt-12"
        >
          <p className="text-sm text-zinc-400">
            {t("hiw_setup_time")}{" "}
            <span className="text-white font-medium">{t("hiw_2_minutes")}</span>
          </p>
        </motion.div>
      </div>
    </section>
  );
}
