import type React from "react";
import { getCompareUiCopy } from "@/lib/compare-ui";
import type { FeatureRating } from "../../comparisons";

export function FeatureCell({
  value,
  locale,
}: {
  value: FeatureRating;
  locale: "en" | "ar";
}): React.ReactElement {
  const copy = getCompareUiCopy(locale);

  if (value === "yes") {
    return (
      <span className="inline-flex items-center gap-1.5 text-emerald-400">
        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
        {copy.yes}
      </span>
    );
  }
  if (value === "no") {
    return (
      <span className="inline-flex items-center gap-1.5 text-red-400">
        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
        {copy.no}
      </span>
    );
  }
  if (value === "partial") {
    return (
      <span className="inline-flex items-center gap-1.5 text-amber-400">
        <svg className="h-5 w-5" fill="none" viewBox="0 0 20 20">
          <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="2" />
          <path
            d="M6 10h8"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        {copy.partial}
      </span>
    );
  }
  if (value === "coming-soon") {
    return (
      <span className="inline-flex items-center gap-1.5 text-blue-400">
        <svg className="h-5 w-5" fill="none" viewBox="0 0 20 20">
          <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="2" />
          <path
            d="M10 6v4l3 3"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        {copy.comingSoon}
      </span>
    );
  }
  return <span className="text-ui-8 text-sm">{value}</span>;
}
