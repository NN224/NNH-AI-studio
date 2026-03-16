import type React from "react";
import type { BlogLocale } from "@/lib/blog-ui";
import { getBlogUiCopy } from "@/lib/blog-ui";

export function BlogHeader({
  locale,
}: {
  locale: BlogLocale;
}): React.ReactElement {
  const copy = getBlogUiCopy(locale);

  return (
    <div className="mb-12 text-center">
      <h1 className="mb-4 text-4xl font-bold tracking-tight text-white md:text-5xl">
        {copy.headerTitle}
      </h1>
      <p className="mx-auto max-w-2xl text-lg text-zinc-400">
        {copy.headerDescription}
      </p>
    </div>
  );
}
