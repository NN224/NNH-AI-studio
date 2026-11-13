"use client";

import type { ReactElement } from "react";
import { Clock, Mail, MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { SiteFooter, SiteHeader } from "@/components/marketing";
import { HairlineColumns } from "@/components/marketing/blueprint/hairline-columns";
import { PageHero } from "@/components/marketing/blueprint/page-hero";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { SectionHeader } from "@/components/marketing/blueprint/section-header";
import { Button } from "@/components/ui/button";
import { ContactForm } from "./contact-form";
import { SocialButton } from "@/components/marketing/social-button";

interface ContactContentProps {
  inquiry?: string;
}

export default function ContactContent({
  inquiry,
}: ContactContentProps): ReactElement {
  const t = useTranslations("contact");
  const tb = useTranslations("blueprint_info");

  return (
    <div className="relative min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <SiteHeader />
      <main>
        <PageHero
          eyebrow={tb("contact_hero_eyebrow")}
          before={tb("contact_hero_before")}
          accent={tb("contact_hero_accent")}
          description={t("hero_description")}
        >
          <HairlineColumns
            columns={3}
            framed
            className="w-full"
            items={[
              <>
                <Mail
                  className="size-5 text-primary"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("email_label")}
                </span>
                <a
                  href="mailto:support@nnh.ae"
                  className="text-lg font-medium text-foreground transition-colors hover:text-primary"
                >
                  support@nnh.ae
                </a>
              </>,
              <>
                <MapPin
                  className="size-5 text-primary"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("location_label")}
                </span>
                <p className="text-lg font-medium text-foreground">
                  {t("location_value")}
                </p>
              </>,
              <>
                <Clock
                  className="size-5 text-primary"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("response_time_label")}
                </span>
                <p className="text-lg font-medium text-foreground">
                  {t("response_time_value")}
                </p>
              </>,
            ]}
          />
        </PageHero>

        <SectionFrame
          index="02"
          className="grid grid-cols-1 gap-10 py-16 lg:grid-cols-12 lg:items-start lg:py-24"
        >
          <div className="flex flex-col items-start gap-8 lg:col-span-5">
            <SectionHeader
              eyebrow={tb("contact_form_eyebrow")}
              before={tb("contact_form_before")}
              accent={tb("contact_form_accent")}
            />
            <div className="flex w-full flex-col items-start gap-3 border-t border-border pt-6">
              <h3 className="text-lg font-semibold text-foreground">
                {t("faq_cta_title")}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {t("faq_cta_description")}
              </p>
              <Button asChild variant="outline" size="sm">
                <Link href="/faq">{t("faq_cta_link")}</Link>
              </Button>
            </div>
            <div className="flex w-full flex-col items-start gap-3 border-t border-border pt-6">
              <h3 className="text-lg font-semibold text-foreground">
                {t("social_title")}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {t("social_description")}
              </p>
              <div className="flex flex-wrap gap-3">
                <SocialButton network="linkedin" label={t("linkedin_cta")} />
                <SocialButton network="instagram" label={t("instagram_cta")} />
              </div>
            </div>
          </div>

          <div className="border-t border-border pt-8 lg:col-span-7 lg:border-s lg:border-t-0 lg:ps-12 lg:pt-0">
            <h3 className="mb-6 text-xl font-semibold text-foreground">
              {t("form_title")}
            </h3>
            <ContactForm inquiry={inquiry} />
          </div>
        </SectionFrame>
      </main>
      <SiteFooter />
    </div>
  );
}
