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
    <div className="min-h-screen bg-[#0c0c0c] text-[#a0a0a0]">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#0c0c0c]/80 border-b border-[#222]">
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-[#666] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {t("home")}
          </Link>
          <Button
            asChild
            size="sm"
            variant="outline"
            className="border-[#222] text-[#a0a0a0] hover:text-white hover:bg-[#1a1a1a]"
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
      <footer className="border-t border-[#222] py-8 mt-20">
        <div className="max-w-4xl mx-auto px-6 flex items-center justify-between">
          <p className="text-xs text-[#333] font-mono">
            // NNH AI Studio v1.1.0-beta
          </p>
          <Link
            href="/"
            className="text-xs text-[#333] hover:text-[#666] transition font-mono"
          >
            {t("built_in_dubai")}
          </Link>
        </div>
      </footer>
    </div>
  );
}
