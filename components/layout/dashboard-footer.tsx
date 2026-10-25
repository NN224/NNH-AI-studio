"use client";

import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useTranslations } from "next-intl";
import { SystemStatus } from "./system-status";

// One footer for every dashboard page, pinned under the scrolling content by the dashboard shell.
export function DashboardFooter(): React.JSX.Element {
  const t = useTranslations("location_layout");
  const tCommon = useTranslations("common");
  const currentYear = new Date().getFullYear();

  return (
    <footer className="flex shrink-0 items-center justify-between gap-3 whitespace-nowrap border-t border-ui-12/5 px-4 py-2 text-xs text-muted-foreground sm:px-6">
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard"
          className="hover:text-foreground transition-colors"
        >
          © {currentYear} {tCommon("app_name")}
        </Link>
        <span aria-hidden="true">•</span>
        <Link
          href="/privacy"
          className="hover:text-foreground transition-colors"
        >
          {t("privacy")}
        </Link>
        <Link href="/terms" className="hover:text-foreground transition-colors">
          {t("terms")}
        </Link>
      </div>
      <SystemStatus />
    </footer>
  );
}
