"use client";

import type React from "react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/section-header";
import { goToPublicPage } from "@/lib/i18n/navigate";
import type {
  ProfileCompleteness,
  ProfileField,
} from "@/lib/profile/completeness";
import { useProfileData, type ProfileData } from "./hooks/use-profile-data";
import {
  BasicInfoSection,
  BrandingSection,
  DescriptionSection,
  HoursSection,
  LocationSection,
  SocialSection,
} from "./_components";
import { DetailsAccordion } from "./_components/hub/details-accordion";
import { EditorPanel } from "./_components/hub/editor-panel";
import { GapsColumn } from "./_components/hub/gaps-column";
import { PlaceCard, type PlaceCardFacts } from "./_components/hub/place-card";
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
      setOpen({ key, origin: "list", field: null });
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
  ): React.ReactNode => {
    const common = {
      data,
      onUpdate: updateSection,
      isUpdating,
      disabled: isGoogleExpired,
      startEditing,
    };
    switch (key) {
      case "basic-info":
        return <BasicInfoSection {...common} />;
      case "hours":
        return <HoursSection {...common} />;
      case "description":
        return (
          <DescriptionSection
            {...common}
            locationId={locationId}
            canOptimizeDescription={canOptimizeDescription}
            onUpgradeClick={() => goToPublicPage("/pricing")}
          />
        );
      case "location":
        return <LocationSection {...common} />;
      case "branding":
        return (
          <BrandingSection
            data={data}
            locationId={locationId}
            disabled={isGoogleExpired}
          />
        );
      case "social":
        return <SocialSection {...common} locationId={locationId} />;
      case "attributes":
        return attributesEditor;
      case "photos":
        return photosEditor;
    }
  };

  const selectField = (field: ProfileField): void =>
    setOpen({ key: FIELD_SECTION[field], origin: "card", field });
  const toggleRow = (key: SectionKey): void =>
    setOpen((cur) =>
      cur?.key === key && cur.origin === "list"
        ? null
        : { key, origin: "list", field: null },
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
              {renderSection(open.key, true)}
            </EditorPanel>
          )}
        </section>
        <GapsColumn completeness={completeness} onSelect={selectField} />
      </div>

      <DetailsAccordion
        open={open?.origin === "list" ? open.key : null}
        onToggle={toggleRow}
        gapCounts={gapCounts(completeness.gaps)}
        attributeCount={attributeCount}
        photoCount={photoCount}
        renderSection={(key) => renderSection(key, false)}
      />
    </div>
  );
}
