"use client";

import type React from "react";
import { motion } from "framer-motion";
import { TrendingUp, MapPin, MessageSquare, Star } from "lucide-react";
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

  const stats = [
    {
      icon: MapPin,
      value: "10,000+",
      label: t("stats_locations_managed"),
      color: "text-blue-400",
    },
    {
      icon: MessageSquare,
      value: "2M+",
      label: t("stats_reviews_responded"),
      color: "text-green-400",
    },
    {
      icon: TrendingUp,
      value: "340%",
      label: t("stats_ranking_boost"),
      color: "text-primary",
    },
    {
      icon: Star,
      value: "4.9/5",
      label: t("stats_customer_rating"),
      color: "text-orange-400",
    },
  ];

  return (
    <section className="relative z-10 py-16 border-y border-zinc-900 bg-zinc-950/50">
      <div className="max-w-6xl mx-auto px-6">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-2 md:grid-cols-4 gap-8"
        >
          {stats.map((stat) => (
            <motion.div
              key={stat.label}
              variants={fadeInUp}
              className="text-center"
            >
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-zinc-900 border border-zinc-800 mb-4">
                <stat.icon className={`w-5 h-5 ${stat.color}`} />
              </div>
              <div className="text-3xl md:text-4xl font-bold text-white mb-1">
                {stat.value}
              </div>
              <div className="text-sm text-zinc-500">{stat.label}</div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
