"use client";

import type React from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Instagram, Linkedin, Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { INSTAGRAM_URL, LINKEDIN_URL } from "@/lib/constants";

export function SiteFooter(): React.ReactElement {
  const t = useTranslations("landing");
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    product: [
      { label: t("nav_features"), href: "/features" },
      { label: t("nav_pricing"), href: "/pricing" },
      { label: t("nav_how_it_works"), href: "/#how-it-works" },
    ],
    resources: [
      { label: t("footer_blog"), href: "/blog" },
      { label: t("footer_compare"), href: "/compare" },
      { label: t("footer_faq"), href: "/faq" },
      { label: t("nav_tools"), href: "/tools" },
      { label: t("footer_changelog"), href: "/changelog" },
      { label: t("footer_status"), href: "/status" },
      { label: t("footer_support"), href: "mailto:support@nnh.ae" },
    ],
    company: [
      { label: t("footer_about"), href: "/about" },
      { label: t("footer_contact"), href: "/contact" },
    ],
    legal: [
      { label: t("footer_privacy"), href: "/privacy" },
      { label: t("footer_terms"), href: "/terms" },
    ],
  };

  return (
    <footer className="border-t border-ui-2 bg-ui-0 pt-16 pb-12 text-sm relative z-10">
      <div className="max-w-6xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="grid grid-cols-2 md:grid-cols-5 gap-10 mb-16"
        >
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <Image
                src="/nnh-logo.png"
                alt="NNH AI Studio"
                width={28}
                height={28}
                className="w-7 h-7"
              />
              <span className="text-ui-12 font-medium tracking-tight">
                NNH AI Studio
              </span>
            </Link>
            <p className="text-xs text-ui-6 max-w-xs mb-6">
              {t("footer_brand_desc")}
            </p>
            <a
              href="mailto:support@nnh.ae"
              className="flex items-center gap-2 text-ui-6 hover:text-ui-12 transition-colors text-xs"
            >
              <Mail className="w-3.5 h-3.5" />
              support@nnh.ae
            </a>
            <a
              href={LINKEDIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex items-center gap-2 text-ui-6 hover:text-ui-12 transition-colors text-xs"
            >
              <Linkedin
                className="w-3.5 h-3.5 text-social-linkedin"
                aria-hidden="true"
              />
              {t("footer_follow_linkedin")}
            </a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex items-center gap-2 text-ui-6 hover:text-ui-12 transition-colors text-xs"
            >
              <Instagram
                className="w-3.5 h-3.5 text-social-instagram-2"
                aria-hidden="true"
              />
              {t("footer_follow_instagram")}
            </a>
          </div>

          {/* Product Links */}
          <div>
            <h4 className="font-medium text-ui-12 mb-4">
              {t("footer_product")}
            </h4>
            <ul className="space-y-2.5 text-ui-6">
              {footerLinks.product.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="hover:text-primary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources Links */}
          <div>
            <h4 className="font-medium text-ui-12 mb-4">
              {t("footer_resources")}
            </h4>
            <ul className="space-y-2.5 text-ui-6">
              {footerLinks.resources.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="hover:text-primary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company Links */}
          <div>
            <h4 className="font-medium text-ui-12 mb-4">
              {t("footer_company")}
            </h4>
            <ul className="space-y-2.5 text-ui-6">
              {footerLinks.company.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="hover:text-primary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal Links */}
          <div>
            <h4 className="font-medium text-ui-12 mb-4">{t("footer_legal")}</h4>
            <ul className="space-y-2.5 text-ui-6">
              {footerLinks.legal.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="hover:text-primary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </motion.div>

        {/* Bottom Bar */}
        <div className="border-t border-ui-2 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-muted-foreground">
            © {currentYear} NNH AI Studio. {t("footer_all_rights_reserved")}
          </p>
          <Button asChild variant="outline" size="xs" className="rounded-full">
            <Link href="/status">
              <div className="relative w-2 h-2">
                <div className="absolute w-full h-full bg-success-bg rounded-full animate-pulse" />
                <div className="relative w-full h-full bg-success-bg rounded-full" />
              </div>
              <span className="text-2xs font-mono text-ui-7">
                {t("footer_all_systems_operational")}
              </span>
            </Link>
          </Button>
        </div>
      </div>
    </footer>
  );
}
