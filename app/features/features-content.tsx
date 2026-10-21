"use client";

import type React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Zap,
  MessageSquare,
  MapPin,
  Star,
  Shield,
  Clock,
  Users,
  TrendingUp,
  Camera,
  Calendar,
  Bell,
  ArrowRight,
  Check,
  ArrowLeft,
} from "lucide-react";
import { useTranslations } from "next-intl";

export default function FeaturesContent(): React.ReactElement {
  const t = useTranslations("features");
  const tPricing = useTranslations("pricing_page");

  const mainFeatures = [
    {
      icon: Zap,
      title: t("main_rank_title"),
      description: t("main_rank_desc"),
      benefits: [
        t("main_rank_b1"),
        t("main_rank_b2"),
        t("main_rank_b3"),
        t("main_rank_b4"),
      ],
      color: "bg-primary/10 text-primary",
      comingSoon: true,
    },
    {
      icon: MessageSquare,
      title: t("main_ai_title"),
      description: t("main_ai_desc"),
      benefits: [
        t("main_ai_b1"),
        t("main_ai_b2"),
        t("main_ai_b3"),
        t("main_ai_b4"),
      ],
      color: "bg-blue-500/10 text-blue-400",
    },
    {
      icon: MapPin,
      title: t("main_multiloc_title"),
      description: t("main_multiloc_desc"),
      benefits: [
        t("main_multiloc_b1"),
        t("main_multiloc_b2"),
        t("main_multiloc_b3"),
        t("main_multiloc_b4"),
      ],
      color: "bg-purple-500/10 text-purple-400",
    },
  ];

  const additionalFeatures = [
    {
      icon: Star,
      title: t("add_review_title"),
      description: t("add_review_desc"),
    },
    {
      icon: Camera,
      title: t("add_photo_title"),
      description: t("add_photo_desc"),
    },
    {
      icon: Calendar,
      title: t("add_post_title"),
      description: t("add_post_desc"),
    },
    {
      icon: TrendingUp,
      title: t("add_analytics_title"),
      description: t("add_analytics_desc"),
    },
    {
      icon: Bell,
      title: t("add_alerts_title"),
      description: t("add_alerts_desc"),
    },
    {
      icon: Users,
      title: t("add_team_title"),
      description: t("add_team_desc"),
    },
    {
      icon: Shield,
      title: t("add_spam_title"),
      description: t("add_spam_desc"),
    },
    {
      icon: Clock,
      title: t("add_hours_title"),
      description: t("add_hours_desc"),
    },
  ];

  return (
    <div className="min-h-screen bg-[#020202] text-zinc-300">
      {/* Header */}
      <header className="border-b border-zinc-900">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/nnh-logo.png"
              alt="NNH AI Studio"
              width={24}
              height={24}
            />
            <span className="text-white font-medium text-sm">
              NNH AI Studio
            </span>
          </Link>
          <Link
            href="/"
            className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            {t("back")}
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 py-20 text-center">
        <span className="inline-block px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-6">
          {t("badge")}
        </span>
        <h1 className="text-4xl md:text-5xl font-semibold text-white mb-6 tracking-tight">
          {t("hero_title_line1")}
          <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-orange-300">
            {t("hero_title_line2")}
          </span>
        </h1>
        <p className="text-lg text-zinc-400 max-w-2xl mx-auto mb-10">
          {t("hero_description")}
        </p>
        <div className="flex justify-center gap-4">
          <Link
            href="/signup"
            className="h-11 px-7 rounded-full bg-primary hover:bg-primary/90 text-white text-sm font-medium transition-all shadow-[0_0_20px_rgba(255,107,0,0.3)] inline-flex items-center gap-2"
          >
            {t("cta_trial")}
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/pricing"
            className="h-11 px-7 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white text-sm font-medium transition-all inline-flex items-center"
          >
            {t("cta_pricing")}
          </Link>
        </div>
      </section>

      {/* Main Features */}
      <section className="max-w-6xl mx-auto px-6 pb-20">
        <div className="grid md:grid-cols-2 gap-8">
          {mainFeatures.map((feature) => (
            <div
              key={feature.title}
              className="p-8 rounded-2xl bg-zinc-900/30 border border-zinc-800 hover:border-zinc-700 transition-all"
            >
              <div
                className={`w-12 h-12 rounded-xl ${feature.color} flex items-center justify-center mb-6`}
              >
                <feature.icon className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-semibold text-white mb-3 flex items-center">
                <span>{feature.title}</span>
                {feature.comingSoon && (
                  <span className="ms-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-zinc-800 text-zinc-400 border border-zinc-700/50">
                    {tPricing("coming_soon")}
                  </span>
                )}
              </h2>
              <p className="text-zinc-400 mb-6 leading-relaxed">
                {feature.description}
              </p>
              <ul className="space-y-2">
                {feature.benefits.map((benefit) => (
                  <li
                    key={benefit}
                    className="flex items-center gap-3 text-sm text-zinc-300"
                  >
                    <Check className="w-4 h-4 text-primary flex-shrink-0" />
                    {benefit}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Additional Features Grid */}
      <section className="max-w-6xl mx-auto px-6 pb-20">
        <h2 className="text-2xl font-semibold text-white mb-8 text-center">
          {t("more_title")}
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {additionalFeatures.map((feature) => (
            <div
              key={feature.title}
              className="p-5 rounded-xl bg-zinc-900/20 border border-zinc-800/50 hover:border-zinc-700 transition-all"
            >
              <feature.icon className="w-5 h-5 text-zinc-500 mb-3" />
              <h3 className="text-sm font-medium text-white mb-1">
                {feature.title}
              </h3>
              <p className="text-xs text-zinc-500">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-4xl mx-auto px-6 pb-20 text-center">
        <div className="p-10 rounded-2xl bg-gradient-to-b from-primary/10 to-zinc-900/50 border border-primary/20">
          <h2 className="text-2xl font-semibold text-white mb-4">
            {t("cta_ready_title")}
          </h2>
          <p className="text-zinc-400 mb-8">{t("cta_ready_desc")}</p>
          <Link
            href="/signup"
            className="h-11 px-8 rounded-full bg-white text-black hover:bg-zinc-200 text-sm font-medium transition-all inline-flex items-center gap-2"
          >
            {t("cta_trial")}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-8">
        <div className="max-w-6xl mx-auto px-6 flex justify-between items-center text-xs text-zinc-600">
          <span>© {new Date().getFullYear()} NNH AI Studio</span>
          <div className="flex gap-6">
            <Link
              href="/pricing"
              className="hover:text-white transition-colors"
            >
              {t("footer_pricing")}
            </Link>
            <Link
              href="/contact"
              className="hover:text-white transition-colors"
            >
              {t("footer_contact")}
            </Link>
            <Link
              href="/privacy"
              className="hover:text-white transition-colors"
            >
              {t("footer_privacy")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
