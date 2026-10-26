"use client";

import type React from "react";
import { useLocale, useTranslations } from "next-intl";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { SiteFooter, SiteHeader } from "@/components/marketing";
import { CtaCircle } from "@/components/marketing/blueprint/cta-circle";
import { Eyebrow } from "@/components/marketing/blueprint/eyebrow";
import { PageHero } from "@/components/marketing/blueprint/page-hero";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { Button } from "@/components/ui/button";
import type { ChangelogEntry } from "@/config/changelog";
import { formatReleaseDate, pickText } from "./localize";

interface ChangelogLayoutProps {
  latestEntry?: ChangelogEntry;
  children: React.ReactNode;
}

const STAT_CELL =
  "flex flex-col gap-1 border-border py-5 md:px-6 md:first:ps-0 md:last:pe-0 [&:not(:first-child)]:border-t md:[&:not(:first-child)]:border-t-0 md:[&:not(:first-child)]:border-s";

export function ChangelogLayout({
  latestEntry,
  children,
}: ChangelogLayoutProps): React.JSX.Element {
  const t = useTranslations("changelog");
  const tb = useTranslations("blueprint_info");
  const tl = useTranslations("landing");
  const locale = useLocale();

  return (
    <div className="relative min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <SiteHeader />
      <main>
        <PageHero
          eyebrow={tb("changelog_eyebrow")}
          before={tb("changelog_before")}
          accent={tb("changelog_accent")}
          description={tb("changelog_description")}
        >
          {latestEntry !== undefined ? (
            <div className="grid w-full grid-cols-1 border-y border-border md:grid-cols-4">
              <div className={STAT_CELL}>
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("version_label")}
                </span>
                <span className="font-mono text-base font-semibold text-foreground">
                  {latestEntry.version}
                </span>
              </div>
              <div className={STAT_CELL}>
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("codename_label")}
                </span>
                <span className="text-base font-medium text-foreground">
                  {pickText(latestEntry.title, locale)}
                </span>
              </div>
              <div className={STAT_CELL}>
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("released_label")}
                </span>
                <span className="text-base tabular-nums text-foreground">
                  {formatReleaseDate(latestEntry.date, locale)}
                </span>
              </div>
              <div className={STAT_CELL}>
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("status_label")}
                </span>
                <span className="inline-flex items-center gap-2 text-base font-medium text-success">
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full bg-success-bg"
                  />
                  {t("current")}
                </span>
              </div>
            </div>
          ) : null}
        </PageHero>

        <SectionFrame
          index="02"
          className="flex flex-col gap-12 py-16 lg:py-24"
        >
          <Eyebrow>{tb("changelog_releases_eyebrow")}</Eyebrow>
          <div className="flex flex-col">{children}</div>
        </SectionFrame>

        <CtaCircle
          index="03"
          eyebrow={tb("changelog_cta_eyebrow")}
          before={tb("changelog_cta_before")}
          accent={tb("changelog_cta_accent")}
          body={tb("changelog_cta_body")}
        >
          <Button asChild size="lg">
            <Link href="/signup">{t("get_started")}</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/status">{tl("footer_status")}</Link>
          </Button>
        </CtaCircle>
      </main>
      <SiteFooter />
    </div>
  );
}
