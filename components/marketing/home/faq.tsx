import type React from "react";
import { getTranslations } from "next-intl/server";
import { Eyebrow } from "@/components/marketing/blueprint/eyebrow";
import { Headline } from "@/components/marketing/blueprint/headline";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

// The live FAQ questions (landing namespace) as hairline rows instead of cards.
export async function Faq(): Promise<React.ReactElement> {
  const t = await getTranslations("landing");
  const th = await getTranslations("home_v3.faq");
  const items = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
    q: t(`faq_q${n}`),
    a: t(`faq_a${n}`),
  }));
  return (
    <SectionFrame
      index="06"
      id="faq"
      className="grid grid-cols-1 gap-10 py-16 lg:grid-cols-12 lg:py-24"
    >
      <div className="flex flex-col items-start gap-6 lg:col-span-5">
        <Eyebrow>{th("eyebrow")}</Eyebrow>
        <Headline before={th("before")} accent={th("accent")} />
      </div>
      <Accordion
        type="single"
        collapsible
        className="w-full border-t border-border lg:col-span-7"
      >
        {items.map((item) => (
          <AccordionItem
            key={item.q}
            value={item.q}
            className="border-b border-border"
          >
            <AccordionTrigger className="py-5 text-start text-base font-medium text-foreground hover:no-underline">
              {item.q}
            </AccordionTrigger>
            <AccordionContent className="pb-5 text-start leading-relaxed text-muted-foreground">
              {item.a}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </SectionFrame>
  );
}
