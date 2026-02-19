"use client";

import type React from "react";
import { motion } from "framer-motion";
import { Star, Quote } from "lucide-react";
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

export function Testimonials(): React.ReactElement {
  const t = useTranslations("landing");

  const testimonials = [
    {
      name: "Sarah Chen",
      role: t("testimonial_1_role"),
      company: t("testimonial_1_company"),
      avatar: "SC",
      rating: 5,
      quote: t("testimonial_1_quote"),
      metric: "340%",
      metricLabel: t("testimonial_1_metric"),
    },
    {
      name: "Marcus Johnson",
      role: t("testimonial_2_role"),
      company: t("testimonial_2_company"),
      avatar: "MJ",
      rating: 5,
      quote: t("testimonial_2_quote"),
      metric: "20hrs",
      metricLabel: t("testimonial_2_metric"),
    },
    {
      name: "Emily Rodriguez",
      role: t("testimonial_3_role"),
      company: t("testimonial_3_company"),
      avatar: "ER",
      rating: 5,
      quote: t("testimonial_3_quote"),
      metric: "3x",
      metricLabel: t("testimonial_3_metric"),
    },
  ];

  return (
    <section id="testimonials" className="relative z-10 py-24">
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
            {t("testimonials_badge")}
          </span>
          <h2 className="text-3xl md:text-4xl font-semibold text-white tracking-tight mb-4">
            {t("testimonials_title")}{" "}
            <span className="text-zinc-500">
              {t("testimonials_title_highlight")}
            </span>
          </h2>
          <p className="text-zinc-400 max-w-xl mx-auto">
            {t("testimonials_description")}
          </p>
        </motion.div>

        {/* Testimonials Grid */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {testimonials.map((testimonial) => (
            <motion.div
              key={testimonial.name}
              variants={fadeInUp}
              className="relative group"
            >
              <div className="h-full p-6 rounded-2xl bg-zinc-900/30 border border-zinc-800 hover:border-zinc-700 transition-all duration-300 flex flex-col">
                {/* Quote Icon */}
                <div className="absolute -top-3 -left-3 w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                  <Quote className="w-3.5 h-3.5 text-primary" />
                </div>

                {/* Stars */}
                <div className="flex gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star
                      key={i}
                      className="w-4 h-4 text-orange-400 fill-orange-400"
                    />
                  ))}
                </div>

                {/* Quote */}
                <p className="text-sm text-zinc-300 leading-relaxed mb-6 flex-grow">
                  "{testimonial.quote}"
                </p>

                {/* Metric Badge */}
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/5 border border-primary/10 mb-6 self-start">
                  <span className="text-lg font-semibold text-primary">
                    {testimonial.metric}
                  </span>
                  <span className="text-[10px] text-zinc-500 uppercase tracking-wider">
                    {testimonial.metricLabel}
                  </span>
                </div>

                {/* Author */}
                <div className="flex items-center gap-3 pt-4 border-t border-zinc-800">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-zinc-700 to-zinc-800 flex items-center justify-center text-xs font-medium text-zinc-300">
                    {testimonial.avatar}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">
                      {testimonial.name}
                    </div>
                    <div className="text-xs text-zinc-500">
                      {testimonial.role} • {testimonial.company}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Trust Badges */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="flex flex-wrap items-center justify-center gap-8 mt-16 pt-8 border-t border-zinc-900"
        >
          <div className="flex items-center gap-2">
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className="w-4 h-4 text-orange-400 fill-orange-400"
                />
              ))}
            </div>
            <span className="text-sm text-zinc-400">
              <span className="text-white font-medium">4.9/5</span>{" "}
              {t("testimonials_on_g2")}
            </span>
          </div>
          <div className="h-4 w-px bg-zinc-800" />
          <div className="text-sm text-zinc-400">
            <span className="text-white font-medium">500+</span>{" "}
            {t("testimonials_businesses_served")}
          </div>
          <div className="h-4 w-px bg-zinc-800" />
          <div className="text-sm text-zinc-400">
            <span className="text-white font-medium">10,000+</span>{" "}
            {t("testimonials_locations_managed")}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
