"use client";

import type React from "react";
import { Sparkles } from "lucide-react";
import type { ReviewGeneratorUiCopy } from "./types";

interface ReviewGeneratorHeroProps {
  copy: ReviewGeneratorUiCopy;
}

export function ReviewGeneratorHero({
  copy,
}: ReviewGeneratorHeroProps): React.ReactElement {
  return (
    <div className="text-center mb-12">
      <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-medium mb-6">
        <Sparkles className="w-3.5 h-3.5" />
        {copy.heroBadge}
      </span>
      <h1 className="text-4xl md:text-5xl font-bold text-ui-12 mb-4 tracking-tight">
        {copy.heroTitle}
        <br />
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-brand-600">
          {copy.heroHighlight}
        </span>
      </h1>
      <p className="text-lg text-ui-7 max-w-lg mx-auto leading-relaxed">
        {copy.heroDescription}
      </p>
    </div>
  );
}
