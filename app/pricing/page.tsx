import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  Check,
  X,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Building2,
  Rocket,
  HelpCircle,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Pricing - Simple, Transparent Plans",
  description:
    "Choose the perfect plan for your business. Start free for 7 days. No credit card required. Cancel anytime.",
  keywords: [
    "NNH AI Studio pricing",
    "Local SEO pricing",
    "GMB management cost",
    "Review management pricing",
  ],
};

const plans = [
  {
    name: "Starter",
    description: "Perfect for single-location businesses",
    price: "49",
    period: "/month",
    yearlyPrice: "39",
    icon: Rocket,
    features: [
      { text: "1 Google Business Profile", included: true },
      { text: "AI Review Responses", included: true },
      { text: "Basic Analytics", included: true },
      { text: "Weekly Rank Tracking", included: true },
      { text: "Email Support", included: true },
      { text: "Competitor Tracking", included: false },
      { text: "API Access", included: false },
      { text: "White-label Reports", included: false },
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
    yearlyPrice: "119",
    icon: Sparkles,
    features: [
      { text: "Up to 10 Locations", included: true },
      { text: "Everything in Starter", included: true },
      { text: "Competitor Tracking (5)", included: true },
      { text: "Daily Rank Tracking", included: true },
      { text: "Bulk Post Scheduling", included: true },
      { text: "Priority Support", included: true },
      { text: "API Access", included: true },
      { text: "White-label Reports", included: false },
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
    yearlyPrice: "Custom",
    icon: Building2,
    features: [
      { text: "Unlimited Locations", included: true },
      { text: "Everything in Professional", included: true },
      { text: "Unlimited Competitors", included: true },
      { text: "White-label Reports", included: true },
      { text: "Dedicated Account Manager", included: true },
      { text: "Custom Integrations", included: true },
      { text: "SLA Guarantee", included: true },
      { text: "On-boarding Training", included: true },
    ],
    cta: "Contact Sales",
    ctaLink: "/contact?inquiry=enterprise",
    highlighted: false,
  },
];

const faqs = [
  {
    question: "Can I switch plans later?",
    answer:
      "Yes! You can upgrade or downgrade your plan at any time. Changes take effect immediately, and we'll prorate any payments.",
  },
  {
    question: "What payment methods do you accept?",
    answer:
      "We accept all major credit cards (Visa, Mastercard, American Express) and can arrange invoicing for Enterprise customers.",
  },
  {
    question: "Is there a contract or commitment?",
    answer:
      "No contracts! All plans are month-to-month. You can cancel anytime with no penalties or hidden fees.",
  },
  {
    question: "What happens after my free trial?",
    answer:
      "After 7 days, you'll be prompted to choose a plan. If you don't, your account will be downgraded to our limited free tier with basic features.",
  },
  {
    question: "Do you offer discounts for yearly billing?",
    answer:
      "Yes! Save 20% when you choose annual billing. That's 2 months free every year.",
  },
  {
    question: "Can I add more locations to my plan?",
    answer:
      "Absolutely! You can add additional locations at any time. Each extra location is $10/month on Starter and $12/month on Professional.",
  },
];

const comparisonFeatures = [
  { name: "Locations", starter: "1", pro: "Up to 10", enterprise: "Unlimited" },
  { name: "AI Review Responses", starter: "50/mo", pro: "500/mo", enterprise: "Unlimited" },
  { name: "Rank Tracking", starter: "Weekly", pro: "Daily", enterprise: "Real-time" },
  { name: "Competitor Tracking", starter: "-", pro: "5", enterprise: "Unlimited" },
  { name: "Team Members", starter: "1", pro: "5", enterprise: "Unlimited" },
  { name: "API Access", starter: "-", pro: "Yes", enterprise: "Yes" },
  { name: "Support", starter: "Email", pro: "Priority", enterprise: "Dedicated" },
  { name: "White-label", starter: "-", pro: "-", enterprise: "Yes" },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#020202] text-zinc-300">
      {/* Header */}
      <header className="border-b border-zinc-900">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/nnh-logo.png" alt="NNH AI Studio" width={24} height={24} />
            <span className="text-white font-medium text-sm">NNH AI Studio</span>
          </Link>
          <Link
            href="/"
            className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 py-20 text-center">
        <span className="inline-block px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-6">
          Pricing
        </span>
        <h1 className="text-4xl md:text-5xl font-semibold text-white mb-6 tracking-tight">
          Simple, transparent
          <br />
          <span className="text-zinc-500">pricing</span>
        </h1>
        <p className="text-lg text-zinc-400 max-w-xl mx-auto">
          Start free for 7 days. No credit card required. Cancel anytime.
        </p>
      </section>

      {/* Pricing Cards */}
      <section className="max-w-6xl mx-auto px-6 pb-20">
        <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative rounded-2xl p-6 lg:p-8 flex flex-col ${
                plan.highlighted
                  ? "bg-gradient-to-b from-primary/10 to-zinc-900/50 border-2 border-primary/30 shadow-[0_0_40px_rgba(255,107,0,0.15)]"
                  : "bg-zinc-900/30 border border-zinc-800 hover:border-zinc-700"
              } transition-all`}
            >
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="px-3 py-1 rounded-full bg-primary text-white text-[10px] font-bold uppercase tracking-wider">
                    {plan.badge}
                  </span>
                </div>
              )}

              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 ${
                  plan.highlighted
                    ? "bg-primary/20 text-primary"
                    : "bg-zinc-800 text-zinc-400"
                }`}
              >
                <plan.icon className="w-6 h-6" />
              </div>

              <h2 className="text-xl font-semibold text-white mb-1">
                {plan.name}
              </h2>
              <p className="text-sm text-zinc-500 mb-6">{plan.description}</p>

              <div className="mb-6">
                <span className="text-4xl font-bold text-white">
                  {plan.price === "Custom" ? "" : "$"}
                  {plan.price}
                </span>
                <span className="text-zinc-500 text-sm">{plan.period}</span>
                {plan.yearlyPrice !== "Custom" && (
                  <p className="text-xs text-zinc-600 mt-1">
                    ${plan.yearlyPrice}/mo billed yearly
                  </p>
                )}
              </div>

              <ul className="space-y-3 mb-8 flex-grow">
                {plan.features.map((feature) => (
                  <li
                    key={feature.text}
                    className="flex items-center gap-3 text-sm"
                  >
                    {feature.included ? (
                      <Check
                        className={`w-4 h-4 flex-shrink-0 ${
                          plan.highlighted ? "text-primary" : "text-zinc-500"
                        }`}
                      />
                    ) : (
                      <X className="w-4 h-4 text-zinc-700 flex-shrink-0" />
                    )}
                    <span
                      className={
                        feature.included ? "text-zinc-300" : "text-zinc-600"
                      }
                    >
                      {feature.text}
                    </span>
                  </li>
                ))}
              </ul>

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
            </div>
          ))}
        </div>
      </section>

      {/* Feature Comparison Table */}
      <section className="max-w-4xl mx-auto px-6 pb-20">
        <h2 className="text-2xl font-semibold text-white mb-8 text-center">
          Compare Plans
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="text-left py-4 text-sm font-medium text-zinc-400">
                  Feature
                </th>
                <th className="text-center py-4 text-sm font-medium text-zinc-400">
                  Starter
                </th>
                <th className="text-center py-4 text-sm font-medium text-primary">
                  Professional
                </th>
                <th className="text-center py-4 text-sm font-medium text-zinc-400">
                  Enterprise
                </th>
              </tr>
            </thead>
            <tbody>
              {comparisonFeatures.map((feature) => (
                <tr key={feature.name} className="border-b border-zinc-800/50">
                  <td className="py-4 text-sm text-zinc-300">{feature.name}</td>
                  <td className="py-4 text-sm text-zinc-500 text-center">
                    {feature.starter}
                  </td>
                  <td className="py-4 text-sm text-white text-center">
                    {feature.pro}
                  </td>
                  <td className="py-4 text-sm text-zinc-500 text-center">
                    {feature.enterprise}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="max-w-3xl mx-auto px-6 pb-20">
        <div className="flex items-center justify-center gap-2 mb-8">
          <HelpCircle className="w-5 h-5 text-zinc-500" />
          <h2 className="text-2xl font-semibold text-white">
            Frequently Asked Questions
          </h2>
        </div>
        <div className="space-y-4">
          {faqs.map((faq) => (
            <div
              key={faq.question}
              className="p-5 rounded-xl bg-zinc-900/30 border border-zinc-800"
            >
              <h3 className="text-white font-medium mb-2">{faq.question}</h3>
              <p className="text-sm text-zinc-400">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-4xl mx-auto px-6 pb-20 text-center">
        <div className="p-10 rounded-2xl bg-gradient-to-b from-zinc-900 to-zinc-900/50 border border-zinc-800">
          <h2 className="text-2xl font-semibold text-white mb-4">
            Still have questions?
          </h2>
          <p className="text-zinc-400 mb-8">
            Our team is here to help you find the right plan for your business.
          </p>
          <div className="flex justify-center gap-4">
            <Link
              href="/contact"
              className="h-11 px-8 rounded-full bg-white text-black hover:bg-zinc-200 text-sm font-medium transition-all inline-flex items-center gap-2"
            >
              Contact Sales
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/signup"
              className="h-11 px-8 rounded-full bg-zinc-800 border border-zinc-700 text-white hover:bg-zinc-700 text-sm font-medium transition-all inline-flex items-center"
            >
              Start Free Trial
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-8">
        <div className="max-w-6xl mx-auto px-6 flex justify-between items-center text-xs text-zinc-600">
          <span>© {new Date().getFullYear()} NNH AI Studio</span>
          <div className="flex gap-6">
            <Link href="/features" className="hover:text-white transition-colors">
              Features
            </Link>
            <Link href="/contact" className="hover:text-white transition-colors">
              Contact
            </Link>
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
