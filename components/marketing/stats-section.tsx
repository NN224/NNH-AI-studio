"use client";

import type React from "react";
import { motion } from "framer-motion";
import { Languages, CheckCircle2, Sparkles, Clock } from "lucide-react";
import { useTranslations } from "next-intl";

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.1,
    },
  },
};

export function StatsSection(): React.ReactElement {
  const t = useTranslations("landing");

  const facts = [
    {
      icon: Languages,
      title: t("fact_replies_title"),
      description: t("fact_replies_desc"),
    },
    {
      icon: CheckCircle2,
      title: t("fact_sync_title"),
      description: t("fact_sync_desc"),
    },
    {
      icon: Sparkles,
      title: t("fact_free_title"),
      description: t("fact_free_desc"),
    },
    {
      icon: Clock,
      title: t("fact_setup_title"),
      description: t("fact_setup_desc"),
    },
  ];

  return (
    <section className="relative z-10 py-12 border-y border-border bg-zinc-950/40">
      <div className="max-w-6xl mx-auto px-6">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {facts.map((fact) => (
            <motion.div
              key={fact.title}
              variants={fadeInUp}
              className="p-5 rounded-xl bg-zinc-900/30 border border-border text-start"
            >
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-zinc-900 border border-border mb-3 text-primary">
                <fact.icon className="w-5 h-5" />
              </div>
              <h3 className="text-base font-semibold text-white mb-1">
                {fact.title}
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {fact.description}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
