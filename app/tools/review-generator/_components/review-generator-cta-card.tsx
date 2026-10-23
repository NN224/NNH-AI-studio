"use client";

import type React from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import type { ReviewGeneratorUiCopy } from "./types";

interface ReviewGeneratorCtaCardProps {
  copy: ReviewGeneratorUiCopy;
}

export function ReviewGeneratorCtaCard({
  copy,
}: ReviewGeneratorCtaCardProps): React.ReactElement {
  return (
    <Card
      size="compact"
      className="mt-8 bg-gradient-to-br from-brand-500/5 to-transparent p-8 md:p-10 text-center"
    >
      <div className="flex justify-center mb-4">
        <div className="w-12 h-12 rounded-xl bg-brand-500/10 flex items-center justify-center">
          <Sparkles className="w-6 h-6 text-brand-400" />
        </div>
      </div>
      <h3 className="text-2xl font-bold text-ui-12 mb-3">
        {copy.ctaTitle}
      </h3>
      <p className="text-ui-7 max-w-lg mx-auto mb-6 leading-relaxed">
        {copy.ctaDescription}
      </p>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <Link href="/signup">
          <Button
            size="lg"
            className="h-12 px-8 bg-brand-500 hover:bg-brand-600 text-ui-12 font-semibold"
          >
            {copy.ctaPrimary}
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </Link>
        <Link href="/features">
          <Button
            size="lg"
            variant="ghost"
            className="h-12 px-8 text-ui-7 hover:text-ui-12"
          >
            {copy.ctaSecondary}
          </Button>
        </Link>
      </div>
    </Card>
  );
}
