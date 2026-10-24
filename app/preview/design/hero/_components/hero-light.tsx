"use client";

import { useState } from "react";
import type React from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { VenueCheck } from "@/components/marketing/hero-v2/venue-check";
import { Button } from "@/components/ui/button";
import { PhoneScene } from "@/components/marketing/hero-v2/phone-scene";
import { HeroProductVisual } from "./hero-product-visual";

// Glass hero candidate: white page, one wide frame. The picture is the animated Google phone in
// light mode ("phone") or the product's reviews inbox ("window"). The venue check stays the main action.
export function HeroLight({
  visual,
}: {
  visual: "phone" | "window";
}): React.ReactElement {
  const t = useTranslations("landing_v2.hero");
  const tLanding = useTranslations("landing");
  const tReviews = useTranslations("home_story.reviews");
  const facts = [
    tLanding("fact_setup_title"),
    tLanding("fact_free_title"),
    tReviews("point_2"),
  ];
  // A venue result is the visitor's own data: it takes the whole hero and the demo phone steps aside.
  const [hasResult, setHasResult] = useState(false);

  return (
    <section className="relative overflow-hidden bg-background">
      {/* A faint dot grid that fades out: texture without colour. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 [background-image:radial-gradient(rgb(var(--ui-4))_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_30%,black,transparent)] opacity-60"
      />
      <div className="relative mx-auto grid w-full max-w-[1360px] grid-cols-1 items-center gap-10 px-6 py-12 sm:gap-16 sm:py-16 lg:grid-cols-12 lg:gap-10 lg:px-10 lg:py-24">
        <div
          className={`flex flex-col items-start gap-6 text-start ${hasResult ? "lg:col-span-12" : "lg:col-span-6"}`}
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
            <span className="size-1.5 rounded-full bg-success-bg" />
            {t("badge")}
          </span>
          <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight text-foreground sm:text-5xl xl:text-[3.25rem]">
            <span className="block">{t("title_line1")}</span>
            <span className="block text-muted-foreground">
              {t("title_line2")}
            </span>
          </h1>
          <p className="max-w-lg text-lg leading-relaxed text-muted-foreground">
            {t("description")}
          </p>
          <div className={hasResult ? "w-full" : "w-full max-w-lg"}>
            <VenueCheck onResultChange={setHasResult} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button asChild variant="outline" size="lg">
              <Link href="/signup">{t("start_free")}</Link>
            </Button>
            <Button asChild variant="ghost" size="lg">
              <Link href="/pricing">{t("see_pricing")}</Link>
            </Button>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-sm text-muted-foreground">
            {facts.map((fact) => (
              <li key={fact} className="flex items-center gap-1.5">
                <Check className="size-4 text-success" aria-hidden="true" />
                {fact}
              </li>
            ))}
          </ul>
        </div>
        <div className={hasResult ? "hidden" : "lg:col-span-6 lg:ps-6"}>
          {visual === "phone" ? <PhoneScene /> : <HeroProductVisual />}
        </div>
      </div>
    </section>
  );
}
