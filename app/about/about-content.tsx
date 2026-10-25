"use client";

import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Image from "next/image";
import { ArrowLeft, Zap, Shield, Globe } from "lucide-react";
import { useTranslations } from "next-intl";

export default function AboutContent(): React.ReactElement {
  const t = useTranslations("about");

  return (
    <div className="min-h-screen flex flex-col bg-ui-0 text-ui-8">
      {/* Header */}
      <header className="border-b border-ui-2">
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/nnh-logo.png"
              alt="NNH AI Studio"
              width={24}
              height={24}
            />
            <span className="text-ui-12 font-medium text-sm">
              NNH AI Studio
            </span>
          </Link>
          <Button
            asChild
            variant="ghost"
            size="auto"
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
          >
            <Link href="/">
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
              {t("back")}
            </Link>
          </Button>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-4xl mx-auto px-6 py-20 text-center">
        <h1 className="text-4xl font-semibold text-ui-12 mb-4">
          {t("hero_title")}
        </h1>
        <p className="text-lg text-ui-7 max-w-2xl mx-auto">
          {t("hero_description")}
        </p>
      </section>

      {/* Mission */}
      <section className="max-w-4xl mx-auto px-6 pb-16">
        <Card size="compact" className="p-8 md:p-12">
          <h2 className="text-2xl font-medium text-ui-12 mb-4">
            {t("mission_title")}
          </h2>
          <p className="text-ui-7 leading-relaxed text-lg">
            {t("mission_description")}
          </p>
        </Card>
      </section>

      {/* Values */}
      <section className="max-w-4xl mx-auto px-6 pb-20">
        <h2 className="text-2xl font-medium text-ui-12 mb-8 text-center">
          {t("values_title")}
        </h2>
        <div className="grid md:grid-cols-3 gap-6">
          <Card size="compact" className="p-6">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <Zap className="w-5 h-5 text-primary" />
            </div>
            <h3 className="text-lg font-medium text-ui-12 mb-2">
              {t("value_innovation")}
            </h3>
            <p className="text-ui-6 text-sm">{t("value_innovation_desc")}</p>
          </Card>

          <Card size="compact" className="p-6">
            <div className="w-10 h-10 rounded-lg bg-info-bg/10 flex items-center justify-center mb-4">
              <Shield className="w-5 h-5 text-info" />
            </div>
            <h3 className="text-lg font-medium text-ui-12 mb-2">
              {t("value_trust")}
            </h3>
            <p className="text-ui-6 text-sm">{t("value_trust_desc")}</p>
          </Card>

          <Card size="compact" className="p-6">
            <div className="w-10 h-10 rounded-lg bg-success-bg/10 flex items-center justify-center mb-4">
              <Globe className="w-5 h-5 text-success" />
            </div>
            <h3 className="text-lg font-medium text-ui-12 mb-2">
              {t("value_simplicity")}
            </h3>
            <p className="text-ui-6 text-sm">{t("value_simplicity_desc")}</p>
          </Card>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-4xl mx-auto px-6 pb-20 text-center">
        <h2 className="text-2xl font-medium text-ui-12 mb-4">
          {t("cta_title")}
        </h2>
        <p className="text-ui-7 mb-8">{t("cta_description")}</p>
        <div className="flex justify-center gap-4">
          <Button asChild variant="outline">
            <Link href="/signup">{t("cta_get_started")}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/contact">{t("cta_contact")}</Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-ui-2 py-8 mt-auto">
        <div className="max-w-4xl mx-auto px-6 flex justify-between items-center text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} NNH AI Studio</span>
          <div className="flex gap-6">
            <Link
              href="/privacy"
              className="hover:text-foreground transition-colors"
            >
              {t("footer_privacy")}
            </Link>
            <Link
              href="/terms"
              className="hover:text-foreground transition-colors"
            >
              {t("footer_terms")}
            </Link>
            <Link
              href="/contact"
              className="hover:text-foreground transition-colors"
            >
              {t("footer_contact")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
