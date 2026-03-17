import type { Metadata } from "next";
import type React from "react";
import { getTranslations } from "next-intl/server";
import { ChangelogLayout, TimelineItem } from "@/components/changelog";
import { changelogData } from "@/config/changelog";
import "./changelog.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return {
    title: t("changelog_title"),
    description: t("changelog_description"),
    alternates: {
      canonical: "https://nnh.ae/changelog",
      languages: {
        en: "https://nnh.ae/changelog",
        ar: "https://nnh.ae/ar/changelog",
        "x-default": "https://nnh.ae/changelog",
      },
    },
  };
}

export default function ChangelogPage(): React.ReactElement {
  return (
    <ChangelogLayout>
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
