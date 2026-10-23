"use client";

import type React from "react";
import { Sparkles } from "lucide-react";
import { formatSeoChecklistTemplate } from "@/lib/seo-checklist-ui";
import { TOTAL_ITEMS } from "./checklist-categories";
import type { SeoChecklistCopy } from "./types";

interface SeoChecklistHeroProps {
  copy: SeoChecklistCopy;
}

export function SeoChecklistHero({
  copy,
}: SeoChecklistHeroProps): React.ReactElement {
  return (
    <div className="text-center mb-12">
      <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-medium mb-6">
        <Sparkles className="w-3.5 h-3.5" />
        {formatSeoChecklistTemplate(copy.heroBadge, { count: TOTAL_ITEMS })}
      </span>
      <h1 className="text-4xl md:text-5xl font-bold text-ui-12 mb-4 tracking-tight">
        {copy.heroTitle}
        <br />
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-brand-600">
          {copy.heroHighlight}
        </span>
      </h1>
      <p className="text-lg text-ui-7 max-w-lg mx-auto leading-relaxed">
        {formatSeoChecklistTemplate(copy.heroDescription, {
          count: TOTAL_ITEMS,
        })}
      </p>
    </div>
  );
}
