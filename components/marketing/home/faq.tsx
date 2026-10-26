import type React from "react";
import { getTranslations } from "next-intl/server";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { HairlineFaq } from "@/components/marketing/blueprint/hairline-faq";
import { SplitSection } from "@/components/marketing/blueprint/split-section";

// The live FAQ questions (landing namespace) as hairline rows instead of cards.
export async function Faq(): Promise<React.ReactElement> {
  const t = await getTranslations("landing");
  const th = await getTranslations("home_v3.faq");
  const tp = await getTranslations("faq_page");
  const items = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
    question: t(`faq_q${n}`),
    answer: t(`faq_a${n}`),
  }));
  return (
    <SplitSection
      index="06"
      id="faq"
      eyebrow={th("eyebrow")}
      before={th("before")}
      accent={th("accent")}
    >
      <HairlineFaq items={items} />
      <Link
        href="/faq"
        className="mt-6 inline-block text-sm text-foreground underline underline-offset-4 hover:text-primary"
      >
        {tp("more_cta")}
      </Link>
    </SplitSection>
  );
}
