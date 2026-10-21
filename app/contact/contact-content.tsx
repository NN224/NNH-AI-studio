"use client";

import {
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactElement,
} from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import Image from "next/image";
import { ArrowLeft, Mail, MapPin, Clock } from "lucide-react";
import { useTranslations } from "next-intl";

export default function ContactContent(): ReactElement {
  const t = useTranslations("contact");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "general",
    message: "",
  });

  const handleFieldChange = (
    event: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ): void => {
    const { name, value } = event.target;
    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    const subject = `[${formData.subject}] ${formData.name}`.trim();
    const body = [
      `Name: ${formData.name}`,
      `Email: ${formData.email}`,
      "",
      formData.message,
    ].join("\n");

    window.location.href = `mailto:support@nnh.ae?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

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
      <main className="max-w-4xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-semibold text-white mb-4">
            {t("hero_title")}
          </h1>
          <p className="text-lg text-zinc-400">{t("hero_description")}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-12">
          {/* Contact Info */}
          <div className="space-y-8">
            <div>
              <h2 className="text-xl font-medium text-white mb-6">
                {t("info_title")}
              </h2>
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Mail className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-white font-medium mb-1">
                      {t("email_label")}
                    </h3>
                    <a
                      href="mailto:support@nnh.ae"
                      className="text-zinc-400 hover:text-primary transition-colors"
                    >
                      support@nnh.ae
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-medium mb-1">
                      {t("location_label")}
                    </h3>
                    <p className="text-zinc-400">{t("location_value")}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center flex-shrink-0">
                    <Clock className="w-5 h-5 text-green-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-medium mb-1">
                      {t("response_time_label")}
                    </h3>
                    <p className="text-zinc-400">{t("response_time_value")}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-zinc-900/30 border border-zinc-800">
              <h3 className="text-white font-medium mb-2">
                {t("faq_cta_title")}
              </h3>
              <p className="text-zinc-500 text-sm mb-4">
                {t("faq_cta_description")}
              </p>
              <Link
                href="/#faq"
                className="text-primary text-sm hover:underline"
              >
                {t("faq_cta_link")}
              </Link>
            </div>
          </div>

          {/* Contact Form */}
          <div className="bg-zinc-900/30 border border-zinc-800 rounded-2xl p-8">
            <h2 className="text-xl font-medium text-white mb-6">
              {t("form_title")}
            </h2>
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <label
                  htmlFor="name"
                  className="block text-sm text-zinc-400 mb-2"
                >
                  {t("form_name")}
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleFieldChange}
                  required
                  className="w-full px-4 py-2.5 rounded-lg bg-black border border-zinc-800 text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-700 transition-colors"
                  placeholder={t("form_name_placeholder")}
                />
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="block text-sm text-zinc-400 mb-2"
                >
                  {t("form_email")}
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleFieldChange}
                  required
                  className="w-full px-4 py-2.5 rounded-lg bg-black border border-zinc-800 text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-700 transition-colors"
                  placeholder={t("form_email_placeholder")}
                />
              </div>

              <div>
                <label
                  htmlFor="subject"
                  className="block text-sm text-zinc-400 mb-2"
                >
                  {t("form_subject")}
                </label>
                <select
                  id="subject"
                  name="subject"
                  value={formData.subject}
                  onChange={handleFieldChange}
                  className="w-full px-4 py-2.5 rounded-lg bg-black border border-zinc-800 text-white focus:outline-none focus:border-zinc-700 transition-colors"
                >
                  <option value="general">{t("subject_general")}</option>
                  <option value="support">{t("subject_support")}</option>
                  <option value="billing">{t("subject_billing")}</option>
                  <option value="feedback">{t("subject_feedback")}</option>
                  <option value="other">{t("subject_other")}</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="message"
                  className="block text-sm text-zinc-400 mb-2"
                >
                  {t("form_message")}
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={5}
                  value={formData.message}
                  onChange={handleFieldChange}
                  required
                  className="w-full px-4 py-2.5 rounded-lg bg-black border border-zinc-800 text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-700 transition-colors resize-none"
                  placeholder={t("form_message_placeholder")}
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-white text-black font-medium hover:bg-zinc-200 transition-colors"
              >
                {t("form_submit")}
              </button>

              <p className="text-xs text-zinc-600 text-center">
                {t("form_privacy_notice")}{" "}
                <Link
                  href="/privacy"
                  className="text-zinc-400 hover:text-white"
                >
                  {t("form_privacy_link")}
                </Link>
              </p>
            </form>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-8 mt-12">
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
            <Link href="/about" className="hover:text-white transition-colors">
              {t("footer_about")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
