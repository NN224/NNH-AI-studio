"use client";

import type React from "react";
import { motion } from "framer-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useTranslations } from "next-intl";

export function FAQ(): React.ReactElement {
  const t = useTranslations("landing");

  const faqs = [
    { question: t("faq_q1"), answer: t("faq_a1") },
    { question: t("faq_q2"), answer: t("faq_a2") },
    { question: t("faq_q3"), answer: t("faq_a3") },
    { question: t("faq_q4"), answer: t("faq_a4") },
    { question: t("faq_q5"), answer: t("faq_a5") },
    { question: t("faq_q6"), answer: t("faq_a6") },
    { question: t("faq_q7"), answer: t("faq_a7") },
    { question: t("faq_q8"), answer: t("faq_a8") },
  ];

  return (
    <section id="faq" className="relative z-10 py-24">
      <div className="max-w-3xl mx-auto px-6">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <span className="inline-block px-3 py-1 rounded-full bg-zinc-900 border border-border text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-4">
            {t("faq_badge")}
          </span>
          <h2 className="text-3xl md:text-4xl font-semibold text-white tracking-tight mb-4">
            {t("faq_title")}{" "}
            <span className="text-primary">{t("faq_title_highlight")}</span>
          </h2>
          <p className="text-zinc-400 text-sm md:text-base">
            {t("faq_description")}
          </p>
        </motion.div>

        {/* Accordion */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <Accordion type="single" collapsible className="w-full space-y-3">
            {faqs.map((faq, index) => (
              <AccordionItem
                key={index}
                value={`item-${index}`}
                className="rounded-xl border border-border bg-zinc-900/30 px-5 data-[state=open]:border-zinc-700 transition-colors"
              >
                <AccordionTrigger className="text-start text-sm md:text-base py-4 font-medium text-white hover:no-underline">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-zinc-400 text-start pb-4">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>

        {/* Contact CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-12 p-6 rounded-2xl bg-zinc-900/30 border border-border text-center"
        >
          <p className="text-sm text-zinc-400 mb-3">
            {t("faq_still_questions")}
          </p>
          <a
            href="mailto:support@nnh.ae"
            className="text-sm text-primary hover:text-primary/80 transition-colors font-medium inline-flex items-center gap-1.5"
          >
            {t("faq_contact_support")}
          </a>
        </motion.div>
      </div>
    </section>
  );
}
