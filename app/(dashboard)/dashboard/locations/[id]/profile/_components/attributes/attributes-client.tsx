"use client";

import { Tags, Search, RefreshCw, AlertCircle, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/section-header";
import { useContext } from "react";
import { AttributeFocusContext } from "../hub/gap-marks";
import { isAttributeConfigured } from "./utils";
import { useAttrTranslations } from "./use-attr-translations";
import { useAttributesState } from "./use-attributes-state";
import { AttributesHeaderStats } from "./attributes-header-stats";
import { AttributeGroupCard } from "./attribute-group-card";
import { GoogleSuggestionsCard } from "./google-suggestions-card";
import { AttributesStickySaveBar } from "./attributes-sticky-save-bar";

interface AttributesClientProps {
  locationId: string;
  primaryCategoryId: string | null;
  regionCode: string;
  isGoogleExpired: boolean;
  /** Which attributes to list first; "missing" shows the unset ones. */
  initialFilter?: "all" | "missing";
}

export function AttributesClient({
  locationId,
  primaryCategoryId,
  regionCode,
  isGoogleExpired,
  initialFilter = "all",
}: AttributesClientProps): React.JSX.Element {
  const t = useAttrTranslations();
  const focusAttributeId = useContext(AttributeFocusContext);

  const {
    filteredGroups,
    stats,
    modifiedAttributes,
    searchQuery,
    setSearchQuery,
    activeFilter,
    setActiveFilter,
    isFetching,
    fetchError,
    isUpdating,
    hasPrimaryCategoryId,
    hasSearchQuery,
    hasFetchError,
    loadAttributes,
    getCurrentValue,
    handleAttributeChange,
    handleDiscard,
    handleSave,
    isGroupExpanded,
    toggleGroup,
  } = useAttributesState({
    locationId,
    primaryCategoryId,
    regionCode,
    initialFilter,
    focusAttributeId,
  });

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4">
          <SectionHeader
            title={t("business_attributes")}
            description={t("business_attributes_desc")}
          />
        </div>

        {/* Stats, search and filters */}
        <AttributesHeaderStats
          stats={stats}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
        />

        {/* Google-suggested changes card */}
        <GoogleSuggestionsCard
          locationId={locationId}
          isGoogleExpired={isGoogleExpired}
          onApplied={() => {
            void loadAttributes();
          }}
        />

        {/* Content area */}
        {isFetching ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="mb-4 h-10 w-10 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {t("loading_attributes")}
            </p>
          </div>
        ) : hasFetchError ? (
          /* Proper Error State with Retry when loading attributes fails */
          <Card size="compact" className="p-0">
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <AlertCircle className="h-12 w-12 text-danger mb-4" />
              <h3 className="mb-2 text-base font-semibold text-foreground">
                {t("failed_to_load_attributes")}
              </h3>
              <p className="mb-6 max-w-md text-sm text-muted-foreground">
                {fetchError || t("failed_to_load_attributes")}
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  void loadAttributes();
                }}
              >
                <RefreshCw className="h-4 w-4" />
                <span>{t("retry")}</span>
              </Button>
            </div>
          </Card>
        ) : !hasPrimaryCategoryId ? (
          /* Empty State for no category set */
          <Card size="compact" className="p-0">
            <EmptyState
              icon={AlertCircle}
              title={t("no_category_set")}
              description={t("no_category_set_desc")}
            />
          </Card>
        ) : filteredGroups.length === 0 ? (
          /* Empty State for no search results or no attributes */
          <Card size="compact" className="p-0">
            <EmptyState
              icon={hasSearchQuery ? Search : Tags}
              title={hasSearchQuery ? t("no_results") : t("no_attributes")}
              description={
                hasSearchQuery
                  ? t("no_attributes_match", { query: searchQuery })
                  : t("no_attributes_available")
              }
              actions={
                hasSearchQuery ? (
                  <Button size="sm" onClick={() => setSearchQuery("")}>
                    {t("clear_search")}
                  </Button>
                ) : undefined
              }
            />
          </Card>
        ) : (
          /* Attribute Groups */
          <div className="space-y-4">
            {filteredGroups.map((group) => (
              <AttributeGroupCard
                key={group.groupName}
                group={group}
                isExpanded={isGroupExpanded(group.groupName)}
                onToggle={() => toggleGroup(group.groupName)}
                disabled={isGoogleExpired}
                modifiedAttributes={
                  new Map(
                    Array.from(modifiedAttributes.entries()).map(([k, v]) => [
                      k,
                      v.value,
                    ]),
                  )
                }
                getCurrentValue={getCurrentValue}
                isAttributeConfigured={isAttributeConfigured}
                onAttributeChange={handleAttributeChange}
              />
            ))}
          </div>
        )}

        {/* Info Card */}
        <Card size="compact">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Tags className="h-5 w-5" />
            </div>
            <div>
              <h4 className="font-medium text-foreground">
                {t("why_attributes_matter")}
              </h4>
              <p className="mt-1 text-xs text-muted-foreground">
                {t("why_attributes_matter_desc")}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Floating save bar, outside the padded column so it sits flush with the bottom edge */}
      <AttributesStickySaveBar
        unsavedCount={modifiedAttributes.size}
        isSaving={isUpdating}
        disabled={isGoogleExpired}
        onSave={() => {
          void handleSave();
        }}
        onDiscard={handleDiscard}
      />
    </>
  );
}
