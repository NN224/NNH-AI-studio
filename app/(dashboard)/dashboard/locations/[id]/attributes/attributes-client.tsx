"use client";

import { Tags, Search, RefreshCw, AlertCircle, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { isAttributeConfigured } from "./_components/utils";
import { useAttrTranslations } from "./_components/use-attr-translations";
import { useAttributesState } from "./_components/use-attributes-state";
import { AttributesExpiredBanner } from "./_components/attributes-banner";
import { AttributesHeaderStats } from "./_components/attributes-header-stats";
import { AttributeGroupCard } from "./_components/attribute-group-card";
import { GoogleSuggestionsCard } from "./_components/google-suggestions-card";
import { AttributesStickySaveBar } from "./_components/attributes-sticky-save-bar";

interface AttributesClientProps {
  locationId: string;
  locationName: string;
  primaryCategoryId: string | null;
  regionCode: string;
  isGoogleExpired: boolean;
}

export function AttributesClient({
  locationId,
  primaryCategoryId,
  regionCode,
  isGoogleExpired,
}: AttributesClientProps): React.JSX.Element {
  const t = useAttrTranslations();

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
  });

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* Expired Google Account Warning Banner */}
      {isGoogleExpired && <AttributesExpiredBanner />}

      {/* Header and Stats */}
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
          <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
          <p className="text-sm text-ui-7">{t("loading_attributes")}</p>
        </div>
      ) : hasFetchError ? (
        /* Proper Error State with Retry when loading attributes fails */
        <Card size="compact" className="p-0">
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <AlertCircle className="h-12 w-12 text-danger mb-4" />
            <h3 className="text-base font-semibold text-ui-12 mb-2">
              {t("failed_to_load_attributes")}
            </h3>
            <p className="text-sm text-ui-7 mb-6 max-w-md">
              {fetchError || t("failed_to_load_attributes")}
            </p>
            <Button
              variant="outline"
              onClick={() => {
                void loadAttributes();
              }}
              className="border-ui-4 gap-2"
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
      <Card size="compact" className="border-info-border/20 bg-info-bg/5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-info-bg/10">
            <Tags className="h-5 w-5 text-info" />
          </div>
          <div>
            <h4 className="font-medium text-ui-12">
              {t("why_attributes_matter")}
            </h4>
            <p className="text-xs text-ui-7 mt-1">
              {t("why_attributes_matter_desc")}
            </p>
          </div>
        </div>
      </Card>

      {/* Sticky Bottom Save Bar (visible only when changes exist) */}
      <AttributesStickySaveBar
        unsavedCount={modifiedAttributes.size}
        isSaving={isUpdating}
        disabled={isGoogleExpired}
        onSave={() => {
          void handleSave();
        }}
        onDiscard={handleDiscard}
      />
    </div>
  );
}
