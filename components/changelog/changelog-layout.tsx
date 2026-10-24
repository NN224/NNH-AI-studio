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
    <div className="min-h-screen bg-background text-muted-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background border-b">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-14 flex items-center justify-between">
          <Button
            asChild
            variant="ghost"
            size="auto"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground"
          >
            <Link href="/">
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
              {t("home")}
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/signup">{t("get_started")}</Link>
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10">
          <div className="max-w-[900px] mx-auto">{children}</div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t py-8 mt-20">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 flex items-center justify-between">
          <p className="text-xs text-muted-foreground font-mono">
            // NNH AI Studio v1.1.0-beta
          </p>
          <Link
            href="/"
            className="text-xs text-muted-foreground hover:text-foreground transition font-mono"
          >
            {t("built_in_dubai")}
          </Link>
        </div>
      </footer>
    </div>
  );
}
