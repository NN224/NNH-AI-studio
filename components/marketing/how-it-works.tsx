"use client";

import type React from "react";
import { motion } from "framer-motion";
import { Link2, BarChart3, Rocket, ArrowRight } from "lucide-react";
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
      color: "from-blue-500 to-cyan-500",
    },
    {
      number: "02",
      icon: BarChart3,
      title: t("hiw_step2_title"),
      description: t("hiw_step2_desc"),
      color: "from-primary to-orange-400",
    },
    {
      number: "03",
      icon: Rocket,
      title: t("hiw_step3_title"),
      description: t("hiw_step3_desc"),
      color: "from-green-500 to-emerald-500",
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
          <span className="inline-block px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-4">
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
              {/* Connector Line (only between steps on desktop) */}
              {index < steps.length - 1 && (
                <div className="hidden md:block absolute top-12 left-full w-full h-px bg-gradient-to-r from-zinc-800 via-zinc-700 to-zinc-800 z-0">
                  <ArrowRight className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-700" />
                </div>
              )}

              <div className="relative p-6 rounded-2xl bg-zinc-900/30 border border-zinc-800 hover:border-zinc-700 transition-all duration-300 h-full">
                {/* Step Number */}
                <div className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                  <span className="text-[10px] font-mono text-zinc-500">
                    {step.number}
                  </span>
                </div>

                {/* Icon */}
                <div
                  className={`w-12 h-12 rounded-xl bg-gradient-to-br ${step.color} p-[1px] mb-5`}
                >
                  <div className="w-full h-full rounded-xl bg-zinc-900 flex items-center justify-center">
                    <step.icon
                      className={`w-5 h-5 bg-gradient-to-br ${step.color} bg-clip-text`}
                      style={{
                        color:
                          step.color === "from-primary to-orange-400"
                            ? "#FF6B00"
                            : step.color === "from-blue-500 to-cyan-500"
                              ? "#3B82F6"
                              : "#22C55E",
                      }}
                    />
                  </div>
                </div>

                {/* Content */}
                <h3 className="text-lg font-medium text-white mb-2">
                  {step.title}
                </h3>
                <p className="text-sm text-zinc-500 leading-relaxed">
                  {step.description}
                </p>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="text-center mt-12"
        >
          <p className="text-sm text-zinc-500 mb-4">
            {t("hiw_setup_time")}{" "}
            <span className="text-white font-medium">{t("hiw_2_minutes")}</span>
          </p>
        </motion.div>
      </div>
    </section>
  );
}
