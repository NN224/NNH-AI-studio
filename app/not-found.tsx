"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Eyebrow } from "@/components/marketing/blueprint/eyebrow";
import { HairlineColumns } from "@/components/marketing/blueprint/hairline-columns";
import { Headline } from "@/components/marketing/blueprint/headline";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { Button } from "@/components/ui/button";
import { Home, ArrowLeft } from "lucide-react";

const QUICK_LINKS = [
  { href: "/dashboard", key: "link_dashboard" },
  { href: "/dashboard/locations", key: "link_locations" },
  { href: "/dashboard/settings", key: "link_settings" },
] as const;

export default function RootNotFound(): React.ReactElement {
  const t = useTranslations("errors");
  const tb = useTranslations("blueprint_access");

  return (
    <main className="min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <SectionFrame
        grid
        className="flex min-h-screen flex-col items-start justify-center gap-7 py-16"
      >
        <Eyebrow>404</Eyebrow>
        <Headline
          as="h1"
          before={tb("not_found.before")}
          accent={tb("not_found.accent")}
          className="max-w-4xl"
        />
        <p className="max-w-lg text-lg leading-relaxed text-muted-foreground">
          {t("page_not_found_description")}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <Button asChild size="lg" className="gap-2">
            <Link href="/">
              <Home className="size-5" aria-hidden="true" />
              {t("go_to_home")}
            </Link>
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="gap-2"
            onClick={() => window.history.back()}
          >
            <ArrowLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
            {t("go_back")}
          </Button>
        </div>

        <nav aria-label={t("quick_links")} className="mt-6 w-full max-w-3xl">
          <p className="mb-3 text-sm font-medium text-foreground">
            {t("quick_links")}
          </p>
          <HairlineColumns
            framed
            items={QUICK_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm text-muted-foreground transition-colors hover:text-primary"
              >
                {t(link.key)}
              </Link>
            ))}
          />
        </nav>
      </SectionFrame>
    </main>
  );
}
