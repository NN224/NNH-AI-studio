"use client";

import type React from "react";
import { PageHero } from "@/components/marketing/blueprint/page-hero";
import type { ReviewGeneratorUiCopy } from "./types";

interface ReviewGeneratorHeroProps {
  copy: ReviewGeneratorUiCopy;
}

export function ReviewGeneratorHero({
  copy,
}: ReviewGeneratorHeroProps): React.ReactElement {
  return (
    <PageHero
      eyebrow={copy.heroBadge}
      before={copy.heroTitle}
      accent={copy.heroHighlight}
      description={copy.heroDescription}
    />
  );
}
