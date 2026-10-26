import type React from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

type FaqItem = { question: string; answer: string };

/** Question list as hairline rows (same look as the homepage FAQ). */
export function HairlineFaq({
  items,
}: {
  items: FaqItem[];
}): React.ReactElement {
  return (
    <Accordion
      type="single"
      collapsible
      className="w-full border-t border-border"
    >
      {items.map((item) => (
        <AccordionItem
          key={item.question}
          value={item.question}
          className="border-b border-border"
        >
          <AccordionTrigger className="py-5 text-start text-base font-medium text-foreground hover:no-underline">
            {item.question}
          </AccordionTrigger>
          <AccordionContent className="pb-5 text-start leading-relaxed text-muted-foreground">
            {item.answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
