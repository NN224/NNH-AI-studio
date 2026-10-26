import type { Metadata } from "next";
import type React from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { ChangelogLayout, TimelineItem } from "@/components/changelog";
import { changelogData } from "@/config/changelog";
import { buildAlternates } from "@/lib/i18n/site-locale";
import type { Locale } from "@/lib/i18n/locale";
import "./changelog.css";

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/changelog", locale);

  return {
    title: t("changelog_title"),
    description: t("changelog_description"),
    alternates,
    openGraph: {
      title: t("changelog_title"),
      description: t("changelog_description"),
      url: alternates.canonical,
      type: "website",
      locale: locale === "ar" ? "ar_AE" : "en_US",
      alternateLocale: locale === "ar" ? "en_US" : "ar_AE",
    },
  };
}

export default function ChangelogPage(): React.ReactElement {
  return (
    <ChangelogLayout latestEntry={changelogData[0]}>
      {changelogData.map((entry, index) => (
        <TimelineItem
          key={entry.version}
          entry={entry}
          index={index}
          isLast={index === changelogData.length - 1}
        />
      ))}
    </ChangelogLayout>
  );
}
