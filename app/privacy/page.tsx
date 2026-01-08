"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";

export default function PrivacyPage() {
  const t = useTranslations("privacy");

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

      {/* Content */}
      <main className="max-w-4xl mx-auto px-6 py-16">
        <h1 className="text-3xl font-semibold text-white mb-2">{t("title")}</h1>
        <p className="text-zinc-500 text-sm mb-12">{t("last_updated")}</p>

        <div className="prose prose-invert prose-zinc max-w-none space-y-8">
          <section>
            <h2 className="text-xl font-medium text-white mb-4">
              1. Introduction
            </h2>
            <p className="text-zinc-400 leading-relaxed">
              NNH AI Studio ("we", "our", or "us") is committed to protecting
              your privacy. This Privacy Policy explains how we collect, use,
              disclose, and safeguard your information when you use our service.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-white mb-4">
              2. Information We Collect
            </h2>
            <p className="text-zinc-400 leading-relaxed mb-4">
              We collect information that you provide directly to us:
            </p>
            <ul className="list-disc list-inside text-zinc-400 space-y-2 ml-4">
              <li>Account information (name, email address)</li>
              <li>
                Google Business Profile data (when you connect your account)
              </li>
              <li>Business information (locations, reviews, photos)</li>
              <li>Usage data and analytics</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-medium text-white mb-4">
              3. How We Use Your Information
            </h2>
            <p className="text-zinc-400 leading-relaxed mb-4">
              We use the information we collect to:
            </p>
            <ul className="list-disc list-inside text-zinc-400 space-y-2 ml-4">
              <li>Provide, maintain, and improve our services</li>
              <li>Sync and manage your Google Business Profile data</li>
              <li>Generate AI-powered responses and recommendations</li>
              <li>Send you technical notices and support messages</li>
              <li>Respond to your comments and questions</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-medium text-white mb-4">
              4. Data Security
            </h2>
            <p className="text-zinc-400 leading-relaxed">
              We implement appropriate technical and organizational security
              measures to protect your personal information. Your data is
              encrypted in transit and at rest. We use industry-standard
              security protocols and regularly review our security practices.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-white mb-4">
              5. Third-Party Services
            </h2>
            <p className="text-zinc-400 leading-relaxed">
              We integrate with Google Business Profile API to provide our
              services. When you connect your Google account, you authorize us
              to access your business data according to Google's OAuth
              permissions. We do not sell your data to third parties.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-white mb-4">
              6. Data Retention
            </h2>
            <p className="text-zinc-400 leading-relaxed">
              We retain your information for as long as your account is active
              or as needed to provide you services. You can request deletion of
              your data at any time by contacting us at support@nnh.ae.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-white mb-4">
              7. Your Rights
            </h2>
            <p className="text-zinc-400 leading-relaxed mb-4">
              You have the right to:
            </p>
            <ul className="list-disc list-inside text-zinc-400 space-y-2 ml-4">
              <li>Access your personal data</li>
              <li>Correct inaccurate data</li>
              <li>Request deletion of your data</li>
              <li>Export your data</li>
              <li>Withdraw consent at any time</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-medium text-white mb-4">
              8. Contact Us
            </h2>
            <p className="text-zinc-400 leading-relaxed">
              If you have any questions about this Privacy Policy, please
              contact us at:{" "}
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
      <footer className="border-t border-zinc-900 py-8">
        <div className="max-w-4xl mx-auto px-6 flex justify-between items-center text-xs text-zinc-600">
          <span>© {new Date().getFullYear()} NNH AI Studio</span>
          <div className="flex gap-6">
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
