"use client";

import type React from "react";
import { PageHero } from "@/components/marketing/blueprint/page-hero";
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
    <PageHero
      eyebrow={formatSeoChecklistTemplate(copy.heroBadge, {
        count: TOTAL_ITEMS,
      })}
      before={copy.heroTitle}
      accent={copy.heroHighlight}
      description={formatSeoChecklistTemplate(copy.heroDescription, {
        count: TOTAL_ITEMS,
      })}
    />
  );
}
