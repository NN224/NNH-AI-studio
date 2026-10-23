"use client";

import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { SystemStatus } from "./system-status";

export function CompactFooter(): React.JSX.Element | null {
  const t = useTranslations("location_layout");
  const tCommon = useTranslations("common");
  const pathname = usePathname();
  const currentYear = new Date().getFullYear();

  // The assistant is a full-height chat; the footer would push its composer up.
  if (pathname.endsWith("/assistant")) return null;

  return (
    <div className="shrink-0 px-4 py-2 border-t border-ui-12/5 flex items-center justify-between text-2xs text-ui-6">
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard"
          className="hover:text-ui-8 transition-colors"
        >
          © {currentYear} {tCommon("app_name")}
        </Link>
        <span>•</span>
        <Link href="/privacy" className="hover:text-ui-8 transition-colors">
          {t("privacy")}
        </Link>
        <Link href="/terms" className="hover:text-ui-8 transition-colors">
          {t("terms")}
        </Link>
      </div>
      <SystemStatus />
    </div>
  );
}
