import type React from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface FaqItem {
  question: string;
  answer: string;
}

/** The one question-and-answer list used by every FAQ on the site. */
export function FaqList({
  items,
  className,
}: {
  items: FaqItem[];
  className?: string;
}): React.ReactElement {
  return (
    <Accordion
      type="single"
      collapsible
      className={cn("w-full space-y-3", className)}
    >
      {items.map((item) => (
        <Card
          key={item.question}
          size="compact"
          className="px-5 py-0 transition-colors has-[[data-state=open]]:border-ui-4"
        >
          <AccordionItem value={item.question}>
            <AccordionTrigger className="py-4 text-start text-sm font-medium text-foreground hover:no-underline md:text-base">
              {item.question}
            </AccordionTrigger>
            <AccordionContent className="pb-4 text-start text-sm leading-relaxed text-muted-foreground">
              {item.answer}
            </AccordionContent>
          </AccordionItem>
        </Card>
      ))}
    </Accordion>
  );
}
