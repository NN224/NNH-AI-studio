"use client";

import type React from "react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/section-header";
import type { CategorySuggestion } from "@/lib/profile/category-suggestions";
import {
  type ProfileCompleteness,
  type ProfileField,
  type ProfileGap,
} from "@/lib/profile/completeness";
import { useProfileData, type ProfileData } from "./hooks/use-profile-data";
import { DetailsAccordion } from "./_components/hub/details-accordion";
import { EditorPanel } from "./_components/hub/editor-panel";
import { GapsColumn } from "./_components/hub/gaps-column";
import { PlaceCard, type PlaceCardFacts } from "./_components/hub/place-card";
import { renderProfileSection } from "./_components/hub/render-section";
import { SectionBody } from "./_components/hub/section-body";
import {
  FIELD_SECTION,
  gapCounts,
  sectionForHash,
  type SectionKey,
} from "./_components/hub/sections";
import { VerdictCard } from "./_components/hub/verdict-card";

interface ProfileClientProps {
  locationId: string;
  initialData: ProfileData | null;
  canOptimizeDescription: boolean;
  isGoogleExpired: boolean;
  completeness: ProfileCompleteness;
  facts: PlaceCardFacts;
  attributeCount: number;
  photoCount: number;
  categorySuggestions: CategorySuggestion[];
  /** Rendered on the server; mounted only while their row or panel is open. */
  attributesEditor: React.ReactNode;
  photosEditor: React.ReactNode;
}

/** Where the open editor is shown: under the place card, or inside its accordion row. */
interface OpenEditor {
  key: SectionKey;
  origin: "card" | "list";
  /** The place-card part that was clicked, when opened from the card or a gap. */
  field: ProfileField | null;
  /** The gap whose button opened it: that gap's input is focused. */
  gap: string | null;
  /** Open in edit mode (any click on the card or a gap button). */
  edit: boolean;
  /** Changes on every click, so the editor is rebuilt and focus lands again. */
  nonce: number;
}

export function ProfileClient({
  locationId,
  initialData,
  canOptimizeDescription,
  isGoogleExpired,
  completeness,
  facts,
  attributeCount,
  photoCount,
  categorySuggestions,
  attributesEditor,
  photosEditor,
}: ProfileClientProps): React.JSX.Element {
  const t = useTranslations("profile");
  const tLayout = useTranslations("location_layout");
  const tHub = useTranslations("profile_hub");
  const tPage = useTranslations("profile_page");
  const { data, updateSection, isUpdating } = useProfileData(
    locationId,
    initialData,
  );
  const [open, setOpen] = useState<OpenEditor | null>(null);

  // Old deep links (#description, #hours, #photos, ...) open their row and scroll to it.
  useEffect(() => {
    const apply = (): void => {
      const key = sectionForHash(window.location.hash);
      if (key === null) return;
      setOpen({
        key,
        origin: "list",
        field: null,
        gap: null,
        edit: false,
        nonce: 0,
      });
      window.setTimeout(
        () => document.getElementById(key)?.scrollIntoView({ block: "start" }),
        50,
      );
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, []);

  if (data === null) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto mb-2 h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            {t("loading_profile")}
          </p>
        </div>
      </div>
    );
  }

  const renderSection = (
    key: SectionKey,
    startEditing: boolean,
    gap: string | null,
  ): React.ReactNode =>
    renderProfileSection(key, {
      data,
      locationId,
      onUpdate: updateSection,
      isUpdating,
      isGoogleExpired,
      startEditing,
      gap,
      canOptimizeDescription,
      categorySuggestions,
      attributesEditor,
      photosEditor,
    });

  const selectGap = (gap: ProfileGap): void =>
    setOpen({
      key: FIELD_SECTION[gap.field],
      origin: "card",
      field: gap.field,
      gap: gap.id,
      edit: true,
      nonce: Date.now(),
    });
  const selectField = (field: ProfileField): void => {
    const gap = completeness.gaps.find((g) => g.field === field);
    if (gap !== undefined) return selectGap(gap);
    setOpen({
      key: FIELD_SECTION[field],
      origin: "card",
      field,
      gap: null,
      edit: true,
      nonce: Date.now(),
    });
  };
  const toggleRow = (key: SectionKey): void =>
    setOpen((cur) =>
      cur?.key === key && cur.origin === "list"
        ? null
        : {
            key,
            origin: "list",
            field: null,
            gap: null,
            edit: false,
            nonce: 0,
          },
    );
  // A warning row inside an opened section: stay where the section is, edit the gap's field.
  const fixInPlace = (gap: ProfileGap): void =>
    setOpen((cur) =>
      cur === null
        ? cur
        : { ...cur, gap: gap.id, edit: true, nonce: Date.now() },
    );
  const body = (cur: OpenEditor): React.ReactNode => (
    <SectionBody
      key={cur.nonce}
      section={cur.key}
      gaps={completeness.gaps}
      focusGap={cur.gap}
      onFix={fixInPlace}
    >
      {renderSection(cur.key, cur.edit, cur.gap)}
    </SectionBody>
  );
  const problems = new Set(completeness.gaps.map((g) => g.field));

  return (
    <div className="space-y-8">
      <SectionHeader
        title={tLayout("tab_profile")}
        description={tHub("profile_desc")}
      />

      {/* Shown once for the whole tab: every editor is disabled by the same cause */}
      {isGoogleExpired && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-warning-border/20 bg-warning-bg/10 p-4 text-sm text-warning"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <AlertTriangle className="size-4 shrink-0 text-warning" />
            <span dir="auto" className="truncate">
              {t("expired_banner.title")}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            asChild
            className="h-8 shrink-0 text-xs"
          >
            <Link href="/dashboard/settings?tab=connected">
              {t("expired_banner.reconnect")}
            </Link>
          </Button>
        </div>
      )}

      <VerdictCard completeness={completeness} />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="min-w-0 space-y-4">
          <h2 className="text-base font-semibold text-foreground">
            {tPage("preview_title")}
          </h2>
          <PlaceCard
            data={data}
            facts={facts}
            active={open?.origin === "card" ? open.field : null}
            problems={problems}
            onSelect={selectField}
          />
          {open?.origin === "card" && (
            <EditorPanel
              key={open.key}
              section={open.key}
              onClose={() => setOpen(null)}
            >
              {body(open)}
            </EditorPanel>
          )}
        </section>
        <GapsColumn completeness={completeness} onSelect={selectGap} />
      </div>

      <DetailsAccordion
        open={open?.origin === "list" ? open.key : null}
        onToggle={toggleRow}
        gapCounts={gapCounts(completeness.gaps)}
        attributeCount={attributeCount}
        photoCount={photoCount}
        renderSection={(key) =>
          open !== null && open.origin === "list" && open.key === key
            ? body(open)
            : null
        }
      />
    </div>
  );
}
