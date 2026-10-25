"use client";

import { useTranslations } from "next-intl";

export function useAttrTranslations(): (
  key: string,
  values?: Record<string, string | number>,
) => string {
  const t = useTranslations("attributes");
  return (key, values) => t(key as never, values as never);
}
