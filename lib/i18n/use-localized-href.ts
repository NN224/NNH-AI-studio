"use client";

import { useCallback } from "react";
import { useLocale } from "next-intl";
import type { Locale } from "./locale";
import { localizePath } from "./site-locale";

export function useLocalizedHref(): (path: string) => string {
  const locale = useLocale() as Locale;
  return useCallback(
    (path: string) => {
      return localizePath(path, locale);
    },
    [locale],
  );
}
