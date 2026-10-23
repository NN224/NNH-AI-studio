"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";

interface ChangelogLayoutProps {
  children: React.ReactNode;
}

export function ChangelogLayout({
  children,
}: ChangelogLayoutProps): React.JSX.Element {
  const t = useTranslations("changelog");

  return (
    <div className="min-h-screen bg-ui-1 text-ui-7">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-ui-1/80 border-b border-ui-3">
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <Button
            asChild
            variant="ghost"
            size="auto"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground"
          >
            <Link href="/">
              <ArrowLeft className="w-4 h-4" />
              {t("home")}
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            variant="outline"
            className="border-ui-3 text-ui-7 hover:text-ui-12 hover:bg-ui-2"
          >
            <Link href="/signup">{t("get_started")}</Link>
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative">
        <div className="max-w-[900px] mx-auto px-6 py-10">{children}</div>
      </main>

      {/* Footer */}
      <footer className="border-t border-ui-3 py-8 mt-20">
        <div className="max-w-4xl mx-auto px-6 flex items-center justify-between">
          <p className="text-xs text-ui-4 font-mono">
            // NNH AI Studio v1.1.0-beta
          </p>
          <Link
            href="/"
            className="text-xs text-ui-4 hover:text-ui-6 transition font-mono"
          >
            {t("built_in_dubai")}
          </Link>
        </div>
      </footer>
    </div>
  );
}
