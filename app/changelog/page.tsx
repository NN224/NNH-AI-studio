import { Metadata } from "next";
import { ChangelogLayout, TimelineItem } from "@/components/changelog";
import { changelogData } from "@/config/changelog";
import "./changelog.css";

export const metadata: Metadata = {
  title: "Changelog | NNH AI Studio",
  description:
    "See what's new in NNH AI Studio. Latest features, improvements, and fixes.",
};

export default function ChangelogPage() {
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
