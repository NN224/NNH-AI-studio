"use client";

import type { ChangelogEntry } from "@/config/changelog";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";

interface TimelineItemProps {
  entry: ChangelogEntry;
  index: number;
  isLast: boolean;
}

export function TimelineItem({
  entry,
  index,
  isLast,
}: TimelineItemProps): React.JSX.Element {
  const t = useTranslations("changelog");
  const stats = {
    new: entry.changes.filter((c) => c.type === "new").length,
    improved: entry.changes.filter((c) => c.type === "improved").length,
    fix: entry.changes.filter((c) => c.type === "fix").length,
  };

  return (
    <>
      {/* Latest version summary */}
      {entry.isCurrent === true && index === 0 && (
        <Card size="compact" className="info-block p-6">
          <div className="command-line">
            <span className="command">nnh changelog --latest</span>
          </div>
          <div className="output">
            <p className="info-line">
              {t("version_label")} <span>{entry.version}</span>
            </p>
            <p className="info-line">
              {t("codename_label")} <span>{entry.codename}</span>
            </p>
            <p className="info-line">
              {t("released_label")} <span>{entry.date}</span>
            </p>
            <p className="info-line">
              {t("status_label")}{" "}
              <span className="is-current">● {t("current")}</span>
            </p>
          </div>
        </Card>
      )}

      {/* Version Block */}
      <div className="version-block">
        <div className="version-header">
          <span className="version-tag">{entry.version}</span>
          <span className="version-codename"># {entry.codename}</span>
          {entry.isCurrent === true && (
            <span className="current-indicator">{t("current")}</span>
          )}
          <span className="version-date">{entry.date}</span>
        </div>

        <div className="changes-table">
          {entry.changes.map((change, changeIndex) => (
            <div key={changeIndex} className="change-row">
              <div className={`change-type ${change.type}`}>
                <span className="type-icon"></span>
                <span>
                  {change.type === "new" && t("type_feat")}
                  {change.type === "improved" && t("type_improve")}
                  {change.type === "fix" && t("type_fix")}
                  {change.type === "breaking" && t("type_breaking")}
                </span>
              </div>
              <div className="change-content">
                <h4>{change.title}</h4>
                {change.description !== undefined &&
                  change.description !== "" && <p>{change.description}</p>}
              </div>
            </div>
          ))}
        </div>

        <Card
          size="compact"
          className="mt-6 flex-row flex-wrap gap-8 font-mono text-xs text-muted-foreground"
        >
          {stats.new > 0 && (
            <div className="stat-item new">
              <span className="count">{stats.new}</span>
              <span>{t("new_features", { count: stats.new })}</span>
            </div>
          )}
          {stats.improved > 0 && (
            <div className="stat-item improved">
              <span className="count">{stats.improved}</span>
              <span>{t("improvements", { count: stats.improved })}</span>
            </div>
          )}
          {stats.fix > 0 && (
            <div className="stat-item fix">
              <span className="count">{stats.fix}</span>
              <span>{t("bug_fixes", { count: stats.fix })}</span>
            </div>
          )}
        </Card>
      </div>

      {!isLast && <hr className="divider" />}
    </>
  );
}
