"use client";

import { motion } from "framer-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    question: "How does NNH AI Studio connect to my Google Business Profile?",
    answer:
      "We use OAuth 2.0, the same secure authentication that Google recommends. You simply click 'Connect' and authorize access through Google's official flow. We never see or store your Google password, and you can revoke access at any time from your Google account settings.",
  },
  {
    question: "Can I manage multiple locations with one account?",
    answer:
      "Absolutely! NNH AI Studio is built specifically for multi-location businesses. Whether you have 5 locations or 500, you can manage them all from a single dashboard. Our bulk editing tools let you update hours, photos, and descriptions across all locations simultaneously.",
  },
  {
    question: "How does the AI review response feature work?",
    answer:
      "Our AI analyzes each review's sentiment, context, and specific mentions to generate personalized responses. You can set the tone (professional, friendly, apologetic) and customize templates. Every response goes through your approval before posting, so you're always in control.",
  },
  {
    question: "What's included in the free trial?",
    answer:
      "The 14-day free trial includes full access to all features: unlimited locations, AI review responses, competitor tracking, and rank monitoring. No credit card required to start. After the trial, you can choose a plan that fits your needs or downgrade to our limited free tier.",
  },
  {
    question: "How accurate is the rank tracking?",
    answer:
      "We use a hyper-local grid system that checks your rankings from multiple geographic points around each location. This gives you a true picture of how you appear to local searchers. Rankings are updated daily, and you can track unlimited keywords per location.",
  },
  {
    question: "Do you offer an API for enterprise integrations?",
    answer:
      "Yes, our Enterprise plan includes full API access with comprehensive documentation. You can integrate NNH AI Studio data into your existing dashboards, CRM systems, or custom reporting tools. We also offer white-label solutions for agencies.",
  },
  {
    question: "What happens to my data if I cancel?",
    answer:
      "Your data remains accessible for 30 days after cancellation, giving you time to export reports and historical data. After that, we securely delete all your information from our servers. We never sell or share your business data with third parties.",
  },
];

export function FAQ() {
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
          <span className="inline-block px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-4">
            FAQ
          </span>
          <h2 className="text-3xl md:text-4xl font-semibold text-white tracking-tight mb-4">
            Frequently asked <span className="text-zinc-500">questions</span>
          </h2>
          <p className="text-zinc-400">
            Everything you need to know about NNH AI Studio.
          </p>
        </motion.div>

        {/* Accordion */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, index) => (
              <AccordionItem key={index} value={`item-${index}`}>
                <AccordionTrigger className="text-left text-sm md:text-base">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed">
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
          className="mt-12 p-6 rounded-2xl bg-zinc-900/30 border border-zinc-800 text-center"
        >
          <p className="text-sm text-zinc-400 mb-3">
            Still have questions?
          </p>
          <a
            href="mailto:support@nnh.ae"
            className="text-sm text-primary hover:text-primary/80 transition-colors font-medium"
          >
            Contact our support team →
          </a>
        </motion.div>
      </div>
    </section>
  );
}
