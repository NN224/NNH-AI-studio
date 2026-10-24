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
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
    <div className="min-h-screen bg-ui-0 text-ui-8">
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
          <Link
            href="/"
            className="flex items-center gap-2 text-ui-6 hover:text-ui-12 transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            {t("back")}
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-semibold text-ui-12 mb-4">
            {t("hero_title")}
          </h1>
          <p className="text-lg text-ui-7">{t("hero_description")}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-12">
          {/* Contact Info */}
          <div className="space-y-8">
            <div>
              <h2 className="text-xl font-medium text-ui-12 mb-6">
                {t("info_title")}
              </h2>
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Mail className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-ui-12 font-medium mb-1">
                      {t("email_label")}
                    </h3>
                    <a
                      href="mailto:support@nnh.ae"
                      className="text-ui-7 hover:text-primary transition-colors"
                    >
                      support@nnh.ae
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-info-bg/10 flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5 text-info" />
                  </div>
                  <div>
                    <h3 className="text-ui-12 font-medium mb-1">
                      {t("location_label")}
                    </h3>
                    <p className="text-ui-7">{t("location_value")}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-success-bg/10 flex items-center justify-center flex-shrink-0">
                    <Clock className="w-5 h-5 text-success" />
                  </div>
                  <div>
                    <h3 className="text-ui-12 font-medium mb-1">
                      {t("response_time_label")}
                    </h3>
                    <p className="text-ui-7">{t("response_time_value")}</p>
                  </div>
                </div>
              </div>
            </div>

            <Card size="compact" className="p-6">
              <h3 className="text-ui-12 font-medium mb-2">
                {t("faq_cta_title")}
              </h3>
              <p className="text-ui-6 text-sm mb-4">
                {t("faq_cta_description")}
              </p>
              <Link
                href="/#faq"
                className="text-primary text-sm hover:underline"
              >
                {t("faq_cta_link")}
              </Link>
            </Card>
          </div>

          {/* Contact Form */}
          <Card size="compact" className="p-8">
            <h2 className="text-xl font-medium text-ui-12 mb-6">
              {t("form_title")}
            </h2>
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="name" className="block text-sm text-ui-7 mb-2">
                  {t("form_name")}
                </label>
                <Input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleFieldChange}
                  required
                  className="bg-black"
                  placeholder={t("form_name_placeholder")}
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm text-ui-7 mb-2">
                  {t("form_email")}
                </label>
                <Input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleFieldChange}
                  required
                  className="bg-black"
                  placeholder={t("form_email_placeholder")}
                />
              </div>

              <div>
                <label
                  htmlFor="subject"
                  className="block text-sm text-ui-7 mb-2"
                >
                  {t("form_subject")}
                </label>
                <Select
                  name="subject"
                  value={formData.subject}
                  onValueChange={(subject) =>
                    setFormData((current) => ({ ...current, subject }))
                  }
                >
                  <SelectTrigger id="subject" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">
                      {t("subject_general")}
                    </SelectItem>
                    <SelectItem value="support">
                      {t("subject_support")}
                    </SelectItem>
                    <SelectItem value="billing">
                      {t("subject_billing")}
                    </SelectItem>
                    <SelectItem value="feedback">
                      {t("subject_feedback")}
                    </SelectItem>
                    <SelectItem value="other">{t("subject_other")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label
                  htmlFor="message"
                  className="block text-sm text-ui-7 mb-2"
                >
                  {t("form_message")}
                </label>
                <Textarea
                  id="message"
                  name="message"
                  rows={5}
                  value={formData.message}
                  onChange={handleFieldChange}
                  required
                  className="bg-black resize-none"
                  placeholder={t("form_message_placeholder")}
                />
              </div>

              <Button
                type="submit"
                variant="outline"
                size="lg"
                className="w-full"
              >
                {t("form_submit")}
              </Button>

              <p className="text-xs text-ui-5 text-center">
                {t("form_privacy_notice")}{" "}
                <Link href="/privacy" className="text-ui-7 hover:text-ui-12">
                  {t("form_privacy_link")}
                </Link>
              </p>
            </form>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-ui-2 py-8 mt-12">
        <div className="max-w-4xl mx-auto px-6 flex justify-between items-center text-xs text-ui-5">
          <span>© {new Date().getFullYear()} NNH AI Studio</span>
          <div className="flex gap-6">
            <Link
              href="/privacy"
              className="hover:text-ui-12 transition-colors"
            >
              {t("footer_privacy")}
            </Link>
            <Link href="/terms" className="hover:text-ui-12 transition-colors">
              {t("footer_terms")}
            </Link>
            <Link href="/about" className="hover:text-ui-12 transition-colors">
              {t("footer_about")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
