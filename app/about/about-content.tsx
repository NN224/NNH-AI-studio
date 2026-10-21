"use client";

import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import Image from "next/image";
import { ArrowLeft, Zap, Shield, Globe } from "lucide-react";
import { useTranslations } from "next-intl";

export default function AboutContent(): React.ReactElement {
  const t = useTranslations("about");

  return (
    <div className="min-h-screen bg-[#020202] text-zinc-300">
      {/* Header */}
      <header className="border-b border-zinc-900">
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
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
      <section className="max-w-4xl mx-auto px-6 py-20 text-center">
        <h1 className="text-4xl font-semibold text-white mb-4">
          {t("hero_title")}
        </h1>
        <p className="text-lg text-zinc-400 max-w-2xl mx-auto">
          {t("hero_description")}
        </p>
      </section>

      {/* Mission */}
      <section className="max-w-4xl mx-auto px-6 pb-16">
        <div className="bg-zinc-900/30 border border-zinc-800 rounded-2xl p-8 md:p-12">
          <h2 className="text-2xl font-medium text-white mb-4">
            {t("mission_title")}
          </h2>
          <p className="text-zinc-400 leading-relaxed text-lg">
            {t("mission_description")}
          </p>
        </div>
      </section>

      {/* Values */}
      <section className="max-w-4xl mx-auto px-6 pb-20">
        <h2 className="text-2xl font-medium text-white mb-8 text-center">
          {t("values_title")}
        </h2>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="p-6 rounded-xl bg-zinc-900/20 border border-zinc-800">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <Zap className="w-5 h-5 text-primary" />
            </div>
            <h3 className="text-lg font-medium text-white mb-2">
              {t("value_innovation")}
            </h3>
            <p className="text-zinc-500 text-sm">
              {t("value_innovation_desc")}
            </p>
          </div>

          <div className="p-6 rounded-xl bg-zinc-900/20 border border-zinc-800">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center mb-4">
              <Shield className="w-5 h-5 text-blue-400" />
            </div>
            <h3 className="text-lg font-medium text-white mb-2">
              {t("value_trust")}
            </h3>
            <p className="text-zinc-500 text-sm">{t("value_trust_desc")}</p>
          </div>

          <div className="p-6 rounded-xl bg-zinc-900/20 border border-zinc-800">
            <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center mb-4">
              <Globe className="w-5 h-5 text-green-400" />
            </div>
            <h3 className="text-lg font-medium text-white mb-2">
              {t("value_simplicity")}
            </h3>
            <p className="text-zinc-500 text-sm">
              {t("value_simplicity_desc")}
            </p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-4xl mx-auto px-6 pb-20 text-center">
        <h2 className="text-2xl font-medium text-white mb-4">
          {t("cta_title")}
        </h2>
        <p className="text-zinc-400 mb-8">{t("cta_description")}</p>
        <div className="flex justify-center gap-4">
          <Link
            href="/signup"
            className="px-6 py-2.5 rounded-full bg-white text-black text-sm font-medium hover:bg-zinc-200 transition-colors"
          >
            {t("cta_get_started")}
          </Link>
          <Link
            href="/contact"
            className="px-6 py-2.5 rounded-full bg-zinc-900 text-white text-sm font-medium border border-zinc-800 hover:bg-zinc-800 transition-colors"
          >
            {t("cta_contact")}
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-8">
        <div className="max-w-4xl mx-auto px-6 flex justify-between items-center text-xs text-zinc-600">
          <span>© {new Date().getFullYear()} NNH AI Studio</span>
          <div className="flex gap-6">
            <Link
              href="/privacy"
              className="hover:text-white transition-colors"
            >
              {t("footer_privacy")}
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              {t("footer_terms")}
            </Link>
            <Link
              href="/contact"
              className="hover:text-white transition-colors"
            >
              {t("footer_contact")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
