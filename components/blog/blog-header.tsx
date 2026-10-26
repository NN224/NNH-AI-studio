import type React from "react";
import { useTranslations } from "next-intl";
import { PageHero } from "@/components/marketing/blueprint/page-hero";
import type { BlogLocale } from "@/lib/blog-ui";
import { getBlogUiCopy } from "@/lib/blog-ui";

export function BlogHeader({
  locale,
}: {
  locale: BlogLocale;
}): React.ReactElement {
  const copy = getBlogUiCopy(locale);
  const tb = useTranslations("blueprint_info");

  return (
    <PageHero
      eyebrow={tb("blog_eyebrow")}
      before={tb("blog_before")}
      accent={tb("blog_accent")}
      description={copy.headerDescription}
    />
  );
}
