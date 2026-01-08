"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";

export default function TermsPage() {
  const t = useTranslations("terms");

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
              1. Acceptance of Terms
            </h2>
            <p className="text-zinc-400 leading-relaxed">
              By accessing or using NNH AI Studio, you agree to be bound by
              these Terms of Service. If you do not agree to these terms, please
              do not use our service.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-white mb-4">
              2. Description of Service
            </h2>
            <p className="text-zinc-400 leading-relaxed">
              NNH AI Studio is a platform that helps businesses manage their
              Google Business Profile. Our services include profile management,
              review monitoring, AI-powered responses, and analytics.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-white mb-4">
              3. User Accounts
            </h2>
            <p className="text-zinc-400 leading-relaxed mb-4">
              When you create an account, you agree to:
            </p>
            <ul className="list-disc list-inside text-zinc-400 space-y-2 ml-4">
              <li>Provide accurate and complete information</li>
              <li>Maintain the security of your account credentials</li>
              <li>Notify us immediately of any unauthorized access</li>
              <li>Be responsible for all activities under your account</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-medium text-white mb-4">
              4. Acceptable Use
            </h2>
            <p className="text-zinc-400 leading-relaxed mb-4">
              You agree not to:
            </p>
            <ul className="list-disc list-inside text-zinc-400 space-y-2 ml-4">
              <li>Violate any applicable laws or regulations</li>
              <li>Infringe on intellectual property rights</li>
              <li>Transmit malicious code or interfere with the service</li>
              <li>Attempt to gain unauthorized access to our systems</li>
              <li>Use the service to spam or send unsolicited messages</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-medium text-white mb-4">
              5. Google Business Profile Integration
            </h2>
            <p className="text-zinc-400 leading-relaxed">
              Our service integrates with Google Business Profile. By using our
              service, you also agree to comply with Google's Terms of Service
              and API policies. We are not responsible for changes to Google's
              services or policies.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-white mb-4">
              6. AI-Generated Content
            </h2>
            <p className="text-zinc-400 leading-relaxed">
              Our service uses AI to generate review responses and
              recommendations. You are responsible for reviewing and approving
              all AI-generated content before publishing. We do not guarantee
              the accuracy or appropriateness of AI-generated content.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-white mb-4">
              7. Intellectual Property
            </h2>
            <p className="text-zinc-400 leading-relaxed">
              NNH AI Studio and its original content, features, and
              functionality are owned by NNH AI Studio and are protected by
              international copyright, trademark, and other intellectual
              property laws.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-white mb-4">
              8. Limitation of Liability
            </h2>
            <p className="text-zinc-400 leading-relaxed">
              NNH AI Studio shall not be liable for any indirect, incidental,
              special, consequential, or punitive damages resulting from your
              use or inability to use the service. Our total liability shall not
              exceed the amount paid by you in the past 12 months.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-white mb-4">
              9. Termination
            </h2>
            <p className="text-zinc-400 leading-relaxed">
              We may terminate or suspend your account at any time for
              violations of these terms. You may also terminate your account at
              any time by contacting us. Upon termination, your right to use the
              service will immediately cease.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-white mb-4">
              10. Changes to Terms
            </h2>
            <p className="text-zinc-400 leading-relaxed">
              We reserve the right to modify these terms at any time. We will
              notify you of any changes by posting the new terms on this page.
              Your continued use of the service after changes constitutes
              acceptance of the new terms.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-white mb-4">
              11. Contact Us
            </h2>
            <p className="text-zinc-400 leading-relaxed">
              If you have any questions about these Terms, please contact us at:{" "}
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
            <Link
              href="/privacy"
              className="hover:text-white transition-colors"
            >
              {t("footer_privacy")}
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
