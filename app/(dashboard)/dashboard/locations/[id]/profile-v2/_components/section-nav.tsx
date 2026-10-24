"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface NavSection {
  id: string;
  label: string;
}

/** "On this page": the merged Profile tab is long, so the side column says where you are. */
export function SectionNav({
  sections,
}: {
  sections: NavSection[];
}): React.JSX.Element {
  const t = useTranslations("profile_hub");
  const [active, setActive] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length > 0) setActive(visible[0].target.id);
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el !== null) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [sections]);

  return (
    <nav aria-label={t("on_this_page")} className="space-y-1">
      <p className="px-3 pb-1 text-xs font-semibold text-muted-foreground">
        {t("on_this_page")}
      </p>
      {sections.map((s) => (
        <a
          key={s.id}
          href={`#${s.id}`}
          aria-current={active === s.id ? "true" : undefined}
          className={cn(
            "block rounded-lg px-3 py-2 text-sm transition-colors",
            active === s.id
              ? "bg-muted font-semibold text-foreground"
              : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
          )}
        >
          {s.label}
        </a>
      ))}
    </nav>
  );
}
