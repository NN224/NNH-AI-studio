import type React from "react";
import { useTranslations } from "next-intl";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Eyebrow } from "@/components/marketing/blueprint/eyebrow";
import { Headline } from "@/components/marketing/blueprint/headline";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";

type Crumb = { label: string; href?: string };

type PageHeroProps = {
  crumbs?: Crumb[];
  eyebrow: string;
  before?: string;
  accent: string;
  after?: string;
  description?: string;
  /** Margin index of the section. */
  index?: string;
  children?: React.ReactNode;
};

/** Opening section of every blueprint page: breadcrumb, chip, headline, description; extra content as children. */
export function PageHero({
  crumbs = [],
  eyebrow,
  before,
  accent,
  after,
  description,
  index = "01",
  children,
}: PageHeroProps): React.ReactElement {
  const t = useTranslations("common");
  return (
    <SectionFrame
      index={index}
      grid
      className="flex flex-col items-start gap-7 pb-14 pt-24 lg:pb-20 lg:pt-32"
    >
      {crumbs.length > 0 ? (
        <nav aria-label={t("breadcrumb")}>
          <ol className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {crumbs.map((crumb, i) => (
              <li key={crumb.label} className="flex items-center gap-2">
                {i > 0 ? <span aria-hidden="true">/</span> : null}
                {crumb.href !== undefined ? (
                  <Link
                    href={crumb.href}
                    className="transition-colors hover:text-foreground"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span aria-current="page" className="text-foreground">
                    {crumb.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      ) : null}
      <Eyebrow>{eyebrow}</Eyebrow>
      <Headline
        as="h1"
        before={before}
        accent={accent}
        after={after}
        className="max-w-5xl lg:text-6xl xl:text-6xl"
      />
      {description !== undefined ? (
        <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
      {children}
    </SectionFrame>
  );
}
