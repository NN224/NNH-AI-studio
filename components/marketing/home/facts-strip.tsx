"use client";

import type React from "react";
import { useTranslations } from "next-intl";

const FACTS = ["replies", "sync", "free", "setup"] as const;

/** Four plain facts in one quiet band, instead of four look-alike cards. */
export function FactsStrip(): React.JSX.Element {
  const t = useTranslations("landing");

  return (
    <section className="relative z-10 border-y border-ui-12/5">
      <dl className="mx-auto grid max-w-6xl gap-8 px-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
        {FACTS.map((fact) => (
          <div key={fact} className="text-start">
            <dt className="text-sm font-semibold text-ui-12">
              {t(`fact_${fact}_title`)}
            </dt>
            <dd className="mt-1 text-sm leading-6 text-ui-7">
              {t(`fact_${fact}_desc`)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
