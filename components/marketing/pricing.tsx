"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Check, Sparkles, Building2, Rocket, ArrowRight } from "lucide-react";

const plans = [
  {
    name: "Starter",
    description: "Perfect for single-location businesses",
    price: "49",
    period: "/month",
    icon: Rocket,
    features: [
      "1 Google Business Profile",
      "AI Review Responses",
      "Basic Analytics",
      "Weekly Rank Tracking",
      "Email Support",
    ],
    cta: "Start Free Trial",
    ctaLink: "/signup?plan=starter",
    highlighted: false,
  },
  {
    name: "Professional",
    description: "For growing multi-location brands",
    price: "149",
    period: "/month",
    icon: Sparkles,
    features: [
      "Up to 10 Locations",
      "Everything in Starter",
      "Competitor Tracking",
      "Daily Rank Tracking",
      "Bulk Post Scheduling",
      "Priority Support",
      "API Access",
    ],
    cta: "Start Free Trial",
    ctaLink: "/signup?plan=professional",
    highlighted: true,
    badge: "Most Popular",
  },
  {
    name: "Enterprise",
    description: "For large organizations & agencies",
    price: "Custom",
    period: "",
    icon: Building2,
    features: [
      "Unlimited Locations",
      "Everything in Professional",
      "White-label Reports",
      "Dedicated Account Manager",
      "Custom Integrations",
      "SLA Guarantee",
      "On-boarding Training",
    ],
    cta: "Contact Sales",
    ctaLink: "/contact?inquiry=enterprise",
    highlighted: false,
  },
];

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

export function Pricing() {
  return (
    <section id="pricing" className="relative z-10 py-24">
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
            Pricing
          </span>
          <h2 className="text-3xl md:text-4xl font-semibold text-white tracking-tight mb-4">
            Simple, transparent <span className="text-zinc-500">pricing</span>
          </h2>
          <p className="text-zinc-400 max-w-xl mx-auto">
            Start free for 7 days. No credit card required. Cancel anytime.
          </p>
        </motion.div>

        {/* Pricing Cards */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8"
        >
          {plans.map((plan) => (
            <motion.div
              key={plan.name}
              variants={fadeInUp}
              className={`relative rounded-2xl p-6 lg:p-8 flex flex-col ${
                plan.highlighted
                  ? "bg-gradient-to-b from-primary/10 to-zinc-900/50 border-2 border-primary/30 shadow-[0_0_40px_rgba(255,107,0,0.15)]"
                  : "bg-zinc-900/30 border border-zinc-800 hover:border-zinc-700"
              } transition-all duration-300`}
            >
              {/* Badge */}
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="px-3 py-1 rounded-full bg-primary text-white text-[10px] font-bold uppercase tracking-wider">
                    {plan.badge}
                  </span>
                </div>
              )}

              {/* Icon */}
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 ${
                  plan.highlighted
                    ? "bg-primary/20 text-primary"
                    : "bg-zinc-800 text-zinc-400"
                }`}
              >
                <plan.icon className="w-6 h-6" />
              </div>

              {/* Plan Name & Description */}
              <h3 className="text-xl font-semibold text-white mb-1">
                {plan.name}
              </h3>
              <p className="text-sm text-zinc-500 mb-6">{plan.description}</p>

              {/* Price */}
              <div className="mb-6">
                <span className="text-4xl font-bold text-white">
                  {plan.price === "Custom" ? "" : "$"}
                  {plan.price}
                </span>
                <span className="text-zinc-500 text-sm">{plan.period}</span>
              </div>

              {/* Features */}
              <ul className="space-y-3 mb-8 flex-grow">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-3 text-sm text-zinc-300"
                  >
                    <Check
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        plan.highlighted ? "text-primary" : "text-zinc-600"
                      }`}
                    />
                    {feature}
                  </li>
                ))}
              </ul>

              {/* CTA Button */}
              <Link
                href={plan.ctaLink}
                className={`w-full py-3 rounded-full text-sm font-medium transition-all text-center ${
                  plan.highlighted
                    ? "bg-primary hover:bg-primary/90 text-white shadow-[0_0_20px_rgba(255,107,0,0.3)]"
                    : "bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700"
                }`}
              >
                {plan.cta}
              </Link>
            </motion.div>
          ))}
        </motion.div>

        {/* Bottom Note */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="text-center mt-12 space-y-4"
        >
          <p className="text-xs text-zinc-600">
            All plans include SSL encryption, GDPR compliance, and 99.9% uptime SLA.
          </p>
          <Link
            href="/pricing"
            className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-primary transition-colors group"
          >
            Compare all plans & features
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
