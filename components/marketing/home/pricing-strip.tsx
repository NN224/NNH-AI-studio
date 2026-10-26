import type React from "react";
import { getTranslations } from "next-intl/server";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { HairlineColumns } from "@/components/marketing/blueprint/hairline-columns";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { SectionHeader } from "@/components/marketing/blueprint/section-header";
import { Button } from "@/components/ui/button";
import { PRO_PRICING } from "@/lib/config/subscription-plans";

const usd = (cents: number): string =>
  `$${(cents / 100).toLocaleString("en-US")}`;

const FEATURES = {
  free: [
    "feature_1_location",
    "feature_review_analysis",
    "feature_ai_drafts_limited",
    "feature_assistant_limited",
    "feature_posts_limited",
    "feature_daily_sync",
  ],
  pro: [
    "feature_unlimited_ai",
    "feature_auto_reply",
    "feature_daily_brief",
    "feature_ai_posts",
    "feature_hourly_sync",
    "feature_team_3",
    "feature_priority_support",
  ],
  agency: [
    "feature_unlimited_locations",
    "feature_everything_in_pro",
    "feature_white_label",
    "feature_api_access",
    "feature_dedicated_manager",
  ],
} as const;
const COMING_SOON = new Set<string>([
  "feature_team_3",
  "feature_white_label",
  "feature_api_access",
]);

// Same three plans, prices and copy as the /pricing page, restyled to hairline columns.
export async function PricingStrip(): Promise<React.ReactElement> {
  const t = await getTranslations("landing");
  const tp = await getTranslations("pricing_page");
  const tPlan = await getTranslations("plan");
  const th = await getTranslations("home_v3.pricing");
  const plans = [
    {
      id: "free",
      price: tp("price_free"),
      note: tp("free_desc"),
      cta: tp("cta_get_started"),
      href: "/signup",
    },
    {
      id: "pro",
      price: usd(PRO_PRICING.firstLocationMonthly),
      note: `${tp("first_location_price")} · +${usd(PRO_PRICING.additionalLocationMonthly)}${t("pricing_per_month")} ${tp("additional_location_price")}`,
      cta: tp("cta_subscribe"),
      href: "/signup?plan=pro",
    },
    {
      id: "agency",
      price: t("pricing_custom"),
      note: tp("agency_desc"),
      cta: t("pricing_contact_sales"),
      href: "/contact?inquiry=enterprise",
    },
  ] as const;
  return (
    <SectionFrame
      index="05"
      id="pricing"
      className="flex flex-col gap-12 py-16 lg:py-24"
    >
      <SectionHeader
        eyebrow={th("eyebrow")}
        before={th("before")}
        accent={th("accent")}
      />
      <HairlineColumns
        framed
        items={plans.map((plan) => (
          <>
            <h3 className="text-xs font-medium tracking-wide text-muted-foreground">
              {tPlan(plan.id)}
            </h3>
            <p className="text-5xl font-semibold tracking-tight text-foreground">
              {plan.price}
              {plan.id === "pro" ? (
                <span className="ms-1 text-base font-normal text-muted-foreground">
                  {t("pricing_per_month")}
                </span>
              ) : null}
            </p>
            <p className="text-sm text-muted-foreground">{plan.note}</p>
            <ul className="flex flex-col gap-2 text-sm text-foreground">
              {FEATURES[plan.id].map((key) => (
                <li key={key} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 size-1.5 shrink-0 rounded-full bg-success-bg"
                  />
                  <span>
                    {tp(key)}
                    {COMING_SOON.has(key) ? (
                      <span className="ms-2 text-xs text-muted-foreground">
                        {tp("coming_soon")}
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
            <Button
              asChild
              variant={plan.id === "pro" ? "default" : "outline"}
              size="lg"
              className="mt-auto w-fit"
            >
              <Link href={plan.href}>{plan.cta}</Link>
            </Button>
          </>
        ))}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">{t("pricing_note")}</p>
        <Link
          href="/pricing"
          className="text-sm text-foreground underline underline-offset-4 hover:text-primary"
        >
          {t("pricing_compare_plans")}
        </Link>
      </div>
    </SectionFrame>
  );
}
