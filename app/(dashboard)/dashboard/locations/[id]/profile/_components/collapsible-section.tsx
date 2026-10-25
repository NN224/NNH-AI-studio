"use client";

import type React from "react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CollapsibleSectionProps {
  id: string;
  /** Height shown before "Show all"; omit to always show everything. */
  previewHeight?: number;
  children: React.ReactNode;
}

/** One section of the merged Profile tab: same spacing and divider, long ones open on request. */
export function CollapsibleSection({
  id,
  previewHeight,
  children,
}: CollapsibleSectionProps): React.JSX.Element {
  const t = useTranslations("profile_hub");
  const [open, setOpen] = useState(false);
  const clipped = previewHeight !== undefined && !open;

  return (
    <section
      id={id}
      // Editing inside a clipped preview opens it, so a sticky save bar inside is never hidden.
      onFocusCapture={() => {
        if (previewHeight !== undefined) setOpen(true);
      }}
      className="scroll-mt-6 border-t border-border pt-6 first:border-t-0 first:pt-0"
    >
      <div
        className={cn("relative", clipped && "overflow-hidden")}
        style={clipped ? { maxHeight: previewHeight } : undefined}
      >
        {children}
        {clipped ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background to-transparent" />
        ) : null}
      </div>
      {previewHeight !== undefined ? (
        <div className="mt-3 flex justify-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
          >
            {open ? t("show_less") : t("show_all")}
            <ChevronDown
              className={cn(
                "size-4 transition-transform",
                open && "rotate-180",
              )}
            />
          </Button>
        </div>
      ) : null}
    </section>
  );
}
