"use client";

import type React from "react";
import { CheckCircle2 } from "lucide-react";
import type { ReviewGeneratorUiCopy } from "./types";

interface ReviewGeneratorTrustSignalsProps {
  copy: ReviewGeneratorUiCopy;
}

export function ReviewGeneratorTrustSignals({
  copy,
}: ReviewGeneratorTrustSignalsProps): React.ReactElement {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-sm text-ui-6">
      <span className="flex items-center gap-1.5">
        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
        {copy.noSignup}
      </span>
      <span className="flex items-center gap-1.5">
        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
        {copy.free}
      </span>
      <span className="flex items-center gap-1.5">
        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
        {copy.instantResults}
      </span>
    </div>
  );
}
