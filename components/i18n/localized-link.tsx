"use client";

import * as React from "react";
import Link from "next/link";
import { useLocalizedHref } from "@/lib/i18n/use-localized-href";

export function LocalizedLink({
  href,
  ...props
}: React.ComponentProps<typeof Link>): React.ReactElement {
  const localize = useLocalizedHref();

  const localizedHref = React.useMemo(() => {
    if (typeof href === "string") {
      return localize(href);
    }
    return href;
  }, [href, localize]);

  return <Link href={localizedHref} {...props} />;
}
