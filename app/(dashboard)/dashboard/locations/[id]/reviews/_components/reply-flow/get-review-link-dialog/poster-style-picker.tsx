"use client";

import type { JSX } from "react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import { posterStyles, type PosterStyle } from "./poster-styles";

interface PosterStylePickerProps {
  selectedStyle: PosterStyle;
  onSelectStyle: (style: PosterStyle) => void;
}

export function PosterStylePicker({
  selectedStyle,
  onSelectStyle,
}: PosterStylePickerProps): JSX.Element {
  const t = useTranslations("reviewLink");

  return (
    <fieldset className="border-0 p-0 m-0">
      <legend className="text-xs text-ui-6 font-medium uppercase tracking-wide">
        {t("poster_style")}
      </legend>
      <div className="mt-2 space-y-2">
        {(Object.keys(posterStyles) as PosterStyle[]).map((key) => (
          <Button
            key={key}
            variant="outline"
            size="sm"
            type="button"
            onClick={() => onSelectStyle(key)}
            aria-pressed={selectedStyle === key}
            className="w-full justify-start rounded-lg"
          >
            {t(posterStyles[key].name)}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}
