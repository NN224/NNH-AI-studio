import type React from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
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
    <Accordion type="single" collapsible className={cn("w-full space-y-3", className)}>
      {items.map((item) => (
        <AccordionItem
          key={item.question}
          value={item.question}
          className="rounded-xl border border-border bg-card px-5 transition-colors data-[state=open]:border-ui-4"
        >
          <AccordionTrigger className="py-4 text-start text-sm font-medium text-foreground hover:no-underline md:text-base">
            {item.question}
          </AccordionTrigger>
          <AccordionContent className="pb-4 text-start text-sm leading-relaxed text-muted-foreground">
            {item.answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
