"use client";

import type React from "react";
import { createContext, useEffect } from "react";
import type { ProfileGap } from "@/lib/profile/completeness";

/** DOM id of the exact input that fixes each gap (gaps not listed have no single input). */
const GAP_TARGET_ID: Readonly<Record<string, string>> = {
  primary_category: "profile-primary-category",
  additional_categories: "profile-additional-category",
  phone: "profile-phone",
  website: "profile-website",
  description: "profile-description",
  description_short: "profile-description",
  logo: "profile-upload-logo",
  cover: "profile-upload-cover",
  photos: "profile-upload-photo",
  photos_few: "profile-upload-photo",
  service_area: "service-area-search",
  menu_link: "attribute-url_menu",
};

/** The attribute the attributes editor should open on (the menu link), or null. */
export const AttributeFocusContext = createContext<string | null>(null);

export function attributeFocusOf(gapId: string | null): string | null {
  return gapId === "menu_link" ? "url_menu" : null;
}

const RING = ["ring-2", "ring-warning/60"];
const POLL_MS = 150;
const GIVE_UP_MS = 4000;

interface GapMarksProps {
  gaps: readonly ProfileGap[];
  /** The gap the user clicked: its input is focused. */
  focusGap: string | null;
  children: React.ReactNode;
}

/** Rings the inputs of this section's gaps and focuses the clicked one; editors may mount late, so it polls briefly. */
export function GapMarks({
  gaps,
  focusGap,
  children,
}: GapMarksProps): React.JSX.Element {
  const ringKey = gaps.map((g) => g.id).join(",");
  useEffect(() => {
    const ids = ringKey === "" ? [] : ringKey.split(",");
    const focusId = focusGap === null ? null : GAP_TARGET_ID[focusGap];
    const marked = new Set<HTMLElement>();
    let focused = focusId === undefined || focusId === null;
    const sweep = (): void => {
      for (const id of ids) {
        const el = document.getElementById(GAP_TARGET_ID[id] ?? "");
        if (el !== null && !marked.has(el)) {
          el.classList.add(...RING);
          marked.add(el);
        }
      }
      const target = focusId ? document.getElementById(focusId) : null;
      if (!focused && target !== null) {
        target.focus();
        target.scrollIntoView({ block: "center", behavior: "smooth" });
        focused = true;
      }
    };
    sweep();
    const timer = window.setInterval(sweep, POLL_MS);
    const stop = window.setTimeout(
      () => window.clearInterval(timer),
      GIVE_UP_MS,
    );
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(stop);
      marked.forEach((el) => el.classList.remove(...RING));
    };
  }, [ringKey, focusGap]);
  return <>{children}</>;
}
