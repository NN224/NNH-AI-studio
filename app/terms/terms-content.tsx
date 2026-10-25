"use client";

import type { ReactElement } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";

export default function TermsContent(): ReactElement {
  const t = useTranslations("legal");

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
              {t("back_to_home")}
            </Link>
          </Button>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-6 py-16">
        <h1 className="text-3xl font-semibold text-ui-12 mb-2">
          {t("terms_title")}
        </h1>
        <p className="text-ui-6 text-sm mb-12">{t("last_updated")}</p>

        <div className="prose prose-invert prose-zinc max-w-none space-y-8">
          <section>
            <h2 className="text-xl font-medium text-ui-12 mb-4">
              {t("terms_section1_title")}
            </h2>
            <p className="text-ui-7 leading-relaxed">
              {t("terms_section1_content")}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-ui-12 mb-4">
              {t("terms_section2_title")}
            </h2>
            <p className="text-ui-7 leading-relaxed">
              {t("terms_section2_content")}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-ui-12 mb-4">
              {t("terms_section3_title")}
            </h2>
            <p className="text-ui-7 leading-relaxed mb-4">
              {t("terms_section3_intro")}
            </p>
            <ul className="list-disc list-inside text-ui-7 space-y-2 ml-4">
              <li>{t("terms_account_accurate")}</li>
              <li>{t("terms_account_security")}</li>
              <li>{t("terms_account_notify")}</li>
              <li>{t("terms_account_responsible")}</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-medium text-ui-12 mb-4">
              {t("terms_section4_title")}
            </h2>
            <p className="text-ui-7 leading-relaxed mb-4">
              {t("terms_section4_intro")}
            </p>
            <ul className="list-disc list-inside text-ui-7 space-y-2 ml-4">
              <li>{t("terms_use_laws")}</li>
              <li>{t("terms_use_ip")}</li>
              <li>{t("terms_use_malicious")}</li>
              <li>{t("terms_use_unauthorized")}</li>
              <li>{t("terms_use_spam")}</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-medium text-ui-12 mb-4">
              {t("terms_section5_title")}
            </h2>
            <p className="text-ui-7 leading-relaxed">
              {t("terms_section5_content")}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-ui-12 mb-4">
              {t("terms_section6_title")}
            </h2>
            <p className="text-ui-7 leading-relaxed">
              {t("terms_section6_content")}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-ui-12 mb-4">
              {t("terms_section7_title")}
            </h2>
            <p className="text-ui-7 leading-relaxed">
              {t("terms_section7_content")}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-ui-12 mb-4">
              {t("terms_section8_title")}
            </h2>
            <p className="text-ui-7 leading-relaxed">
              {t("terms_section8_content")}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-ui-12 mb-4">
              {t("terms_section9_title")}
            </h2>
            <p className="text-ui-7 leading-relaxed">
              {t("terms_section9_content")}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-ui-12 mb-4">
              {t("terms_section10_title")}
            </h2>
            <p className="text-ui-7 leading-relaxed">
              {t("terms_section10_content")}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-ui-12 mb-4">
              {t("terms_section11_title")}
            </h2>
            <p className="text-ui-7 leading-relaxed">
              {t("terms_section11_content")}{" "}
              <a
                href="mailto:support@nnh.ae"
                className="text-primary hover:underline"
              >
                support@nnh.ae
              </a>
            </p>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-ui-2 py-8 mt-auto">
        <div className="max-w-4xl mx-auto px-6 flex justify-between items-center text-xs text-ui-5">
          <span>© {new Date().getFullYear()} NNH AI Studio</span>
          <div className="flex gap-6">
            <Link
              href="/privacy"
              className="hover:text-ui-12 transition-colors"
            >
              {t("privacy_policy")}
            </Link>
            <Link
              href="/contact"
              className="hover:text-ui-12 transition-colors"
            >
              {t("contact")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
