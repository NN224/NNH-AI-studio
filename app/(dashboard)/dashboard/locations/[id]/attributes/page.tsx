"use client";

import { useParams } from "next/navigation";
import { useEffect, useState, useMemo, useCallback } from "react";
import {
  Tags,
  Wifi,
  Car,
  Accessibility,
  CreditCard,
  Dog,
  Utensils,
  Flame,
  Sparkles,
  Loader2,
  CheckCircle2,
  Search,
  Save,
  RefreshCw,
  AlertCircle,
  ChevronDown,
  Check,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import {
  SectionHeader,
  Card,
  EmptyState,
  PageSkeleton,
} from "@/components/locations/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  CustomSelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  getGroupedAttributes,
  updateLocationAttributes,
  type AttributeGroup,
  type AttributeMetadata,
  type LocationAttribute,
} from "@/app/actions/attributes";
import { getLocationAction } from "@/app/actions/locations";
import { useServerAction } from "@/hooks/use-server-action";
import { logError } from "@/lib/logger";

// ============================================================================
// Icons for attribute groups
// ============================================================================

const groupIcons: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  Accessibility: Accessibility,
  Amenities: Wifi,
  Parking: Car,
  Payments: CreditCard,
  "Dining options": Utensils,
  Offerings: Utensils,
  Highlights: Flame,
  "Popular for": Flame,
  Pets: Dog,
  default: Sparkles,
};

const groupColors: Record<string, string> = {
  Accessibility: "text-blue-400 bg-blue-500/10",
  Amenities: "text-emerald-400 bg-emerald-500/10",
  Parking: "text-amber-400 bg-amber-500/10",
  Payments: "text-purple-400 bg-purple-500/10",
  "Dining options": "text-orange-400 bg-orange-500/10",
  Offerings: "text-pink-400 bg-pink-500/10",
  Highlights: "text-red-400 bg-red-500/10",
  "Popular for": "text-cyan-400 bg-cyan-500/10",
  default: "text-zinc-400 bg-zinc-500/10",
};

// ============================================================================
// Attribute Item Component
// ============================================================================

interface AttributeItemProps {
  metadata: AttributeMetadata;
  value: boolean | string | string[];
  isSet: boolean;
  isModified: boolean;
  onChange: (value: boolean | string | string[]) => void;
}

function AttributeItem({
  metadata,
  value,
  isSet,
  isModified,
  onChange,
}: AttributeItemProps): React.JSX.Element {
  const t = useTranslations("attributes");
  const [showOptions, setShowOptions] = useState(false);

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 p-3 rounded-xl border transition-all",
        isModified
          ? "border-primary/30 bg-primary/5"
          : isSet
            ? "border-emerald-500/20 bg-emerald-500/5"
            : "border-white/5 bg-zinc-900/30 hover:border-white/10",
      )}
    >
      {/* Left: Status + Name */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {isSet || isModified ? (
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          </div>
        ) : (
          <div className="h-6 w-6 rounded-full border-2 border-dashed border-zinc-700" />
        )}
        <div className="min-w-0">
          <p
            className={cn(
              "text-sm font-medium truncate",
              isSet || isModified ? "text-white" : "text-zinc-400",
            )}
          >
            {metadata.displayName}
          </p>
        </div>
        {isModified && (
          <Badge className="bg-primary/20 text-primary border-0 text-[10px]">
            {t("changed")}
          </Badge>
        )}
      </div>

      {/* Right: Control */}
      <div className="shrink-0">
        {metadata.valueType === "BOOL" && (
          <Switch
            checked={value as boolean}
            onCheckedChange={(checked) => onChange(checked)}
            className="data-[state=checked]:bg-emerald-500"
          />
        )}

        {metadata.valueType === "ENUM" &&
          metadata.valueMetadata !== null &&
          metadata.valueMetadata !== undefined && (
            <Select
              value={(value as string) || "__not_set__"}
              onValueChange={(v) => {
                onChange(v === "__not_set__" ? "" : v);
              }}
            >
              <SelectTrigger className="w-[160px] h-9 bg-zinc-800/50 border-zinc-700 text-sm">
                <SelectValue placeholder={t("select")} />
              </SelectTrigger>
              <CustomSelectContent className="bg-zinc-900 border-zinc-700">
                <SelectItem value="__not_set__">{t("not_set")}</SelectItem>
                {metadata.valueMetadata
                  .filter(
                    (opt) =>
                      opt.value !== null &&
                      opt.value !== undefined &&
                      String(opt.value) !== "",
                  )
                  .map((opt) => (
                    <SelectItem
                      key={String(opt.value)}
                      value={String(opt.value)}
                    >
                      {opt.displayName}
                    </SelectItem>
                  ))}
              </CustomSelectContent>
            </Select>
          )}

        {metadata.valueType === "REPEATED_ENUM" &&
          metadata.valueMetadata !== null &&
          metadata.valueMetadata !== undefined && (
            <Popover open={showOptions} onOpenChange={setShowOptions}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 border-zinc-700 bg-zinc-800/50 gap-2"
                >
                  <span>
                    {t("n_selected", { count: (value as string[]).length })}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-72 p-2 bg-zinc-900 border-zinc-700"
                align="end"
              >
                <div className="space-y-1 max-h-64 overflow-y-auto">
                  {metadata.valueMetadata
                    .filter(
                      (opt) =>
                        opt.value !== null &&
                        opt.value !== undefined &&
                        String(opt.value) !== "",
                    )
                    .map((opt) => {
                      const optValue = String(opt.value);
                      const isSelected = (value as string[]).includes(optValue);
                      return (
                        <button
                          key={optValue}
                          onClick={() => {
                            const current = value as string[];
                            if (isSelected) {
                              onChange(current.filter((v) => v !== optValue));
                            } else {
                              onChange([...current, optValue]);
                            }
                          }}
                          className={cn(
                            "w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-left transition-colors",
                            isSelected
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "text-zinc-400 hover:bg-zinc-800",
                          )}
                        >
                          {isSelected ? (
                            <Check className="h-4 w-4 shrink-0" />
                          ) : (
                            <div className="w-4 h-4" />
                          )}
                          <span className="truncate">{opt.displayName}</span>
                        </button>
                      );
                    })}
                </div>
              </PopoverContent>
            </Popover>
          )}

        {metadata.valueType === "URL" && (
          <Input
            type="url"
            value={value as string}
            onChange={(e) => {
              onChange(e.target.value);
            }}
            placeholder={t("enter_url")}
            className="w-[200px] h-9 bg-zinc-800/50 border-zinc-700 text-sm"
          />
        )}
      </div>
    </div>
  );
}

// ============================================================================
// Attribute Group Component
// ============================================================================

interface AttributeGroupCardProps {
  group: AttributeGroup;
  modifiedAttributes: Map<string, LocationAttribute>;
  getCurrentValue: (
    metadata: AttributeMetadata,
    value: LocationAttribute | null,
  ) => boolean | string | string[];
  onAttributeChange: (
    attributeId: string,
    valueType: string,
    value: boolean | string | string[],
  ) => void;
  defaultExpanded?: boolean;
  isAttributeConfigured: (
    metadata: AttributeMetadata,
    value: LocationAttribute | null,
  ) => boolean;
}

function AttributeGroupCard({
  group,
  modifiedAttributes,
  getCurrentValue,
  onAttributeChange,
  defaultExpanded = false,
  isAttributeConfigured,
}: AttributeGroupCardProps): React.JSX.Element {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const Icon = groupIcons[group.groupName] ?? groupIcons.default;
  const colorClass = groupColors[group.groupName] ?? groupColors.default;

  const setCount = group.attributes.filter(({ metadata, value }) =>
    isAttributeConfigured(metadata, value),
  ).length;
  const modifiedCount = group.attributes.filter((a) =>
    modifiedAttributes.has(a.metadata.attributeId),
  ).length;

  return (
    <div className="rounded-2xl border border-orange-500 bg-zinc-900/50 overflow-hidden">
      {/* Header */}
      <button
        onClick={() => {
          setIsExpanded(!isExpanded);
        }}
        className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className={cn("p-2.5 rounded-xl", colorClass)}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="text-left">
            <h3 className="text-sm font-medium text-white">
              {group.groupName}
            </h3>
            <p className="text-xs text-zinc-500">
              {setCount} of {group.attributes.length} configured
              {modifiedCount > 0 && (
                <span className="text-primary ml-2">
                  • {modifiedCount} changed
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Progress indicator */}
          <div className="hidden sm:flex items-center gap-2">
            <div className="w-24 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all"
                style={{
                  width: `${(setCount / group.attributes.length) * 100}%`,
                }}
              />
            </div>
            <span className="text-xs text-zinc-500 w-8">
              {Math.round((setCount / group.attributes.length) * 100)}%
            </span>
          </div>

          <ChevronDown
            className={cn(
              "h-5 w-5 text-zinc-500 transition-transform",
              isExpanded && "rotate-180",
            )}
          />
        </div>
      </button>

      {/* Content */}
      {isExpanded && (
        <div className="px-4 pb-4 space-y-2">
          {group.attributes.map(({ metadata, value }) => (
            <AttributeItem
              key={metadata.attributeId}
              metadata={metadata}
              value={getCurrentValue(metadata, value)}
              isSet={isAttributeConfigured(metadata, value)}
              isModified={modifiedAttributes.has(metadata.attributeId)}
              onChange={(newValue) =>
                onAttributeChange(
                  metadata.attributeId,
                  metadata.valueType,
                  newValue,
                )
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export default function AttributesPage(): React.JSX.Element {
  const params = useParams();
  const locationId = params.id as string;
  const locale = useLocale();
  const t = useTranslations("attributes");

  // State
  const [location, setLocation] = useState<{
    id: string;
    locationName: string;
    primaryCategoryId: string | null;
    address: { regionCode?: string | null } | null;
  } | null>(null);
  const [groups, setGroups] = useState<AttributeGroup[]>([]);
  const [modifiedAttributes, setModifiedAttributes] = useState<
    Map<string, LocationAttribute>
  >(new Map());
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "set" | "missing">(
    "all",
  );
  const [isLocationLoading, setIsLocationLoading] = useState(true);

  // Server actions
  const {
    execute: executeFetch,
    isPending: isFetching,
    error: fetchError,
  } = useServerAction(getGroupedAttributes, {
    showSuccessToast: false,
    showErrorToast: false,
  });

  const { execute: executeUpdate, isPending: isUpdating } = useServerAction(
    updateLocationAttributes,
    { successMessage: t("attributes_saved") },
  );

  const primaryCategoryId = location?.primaryCategoryId;
  const hasPrimaryCategoryId =
    primaryCategoryId !== null && primaryCategoryId !== undefined;
  const hasSearchQuery = searchQuery.trim() !== "";
  const hasFetchError =
    fetchError !== null && fetchError !== undefined && fetchError !== "";

  // Fetch location data
  useEffect(() => {
    async function fetchLocation(): Promise<void> {
      try {
        const result = await getLocationAction({ locationId });
        if (
          !result.success ||
          result.data?.location === null ||
          result.data?.location === undefined
        ) {
          throw new Error(result.error ?? "Failed to fetch location");
        }
        const loc = result.data.location;
        setLocation({
          id: loc.id,
          locationName: loc.locationName,
          primaryCategoryId: loc.primaryCategoryId,
          address: loc.address as { regionCode?: string | null } | null,
        });
      } catch (error) {
        logError("Error:", error);
        toast.error(t("failed_to_load_location"));
      } finally {
        setIsLocationLoading(false);
      }
    }
    void fetchLocation();
  }, [locationId, t]);

  // Load attributes
  const loadAttributes = useCallback(async (): Promise<void> => {
    if (primaryCategoryId === null || primaryCategoryId === undefined) return;

    const result = await executeFetch({
      locationId,
      categoryId: primaryCategoryId,
      regionCode: location?.address?.regionCode ?? "AE",
      languageCode: locale.startsWith("ar") ? "ar" : "en",
    });

    const groupsData = result?.data?.groups;
    if (result?.success && Array.isArray(groupsData)) {
      setGroups(groupsData);
    }
  }, [
    executeFetch,
    locale,
    locationId,
    primaryCategoryId,
    location?.address?.regionCode,
  ]);

  // Load attributes when location is ready
  useEffect(() => {
    if (hasPrimaryCategoryId) {
      void loadAttributes();
    }
  }, [hasPrimaryCategoryId, loadAttributes]);

  // Handle attribute change
  const handleAttributeChange = (
    attributeId: string,
    valueType: string,
    value: boolean | string | string[],
  ): void => {
    setModifiedAttributes((prev) => {
      const next = new Map(prev);

      const attr: LocationAttribute = {
        name: `locations/${locationId}/attributes/${attributeId}`,
        valueType: valueType as LocationAttribute["valueType"],
      };

      if (valueType === "BOOL") {
        const boolValue = value === true || value === "true";
        attr.values = boolValue ? ["true"] : ["false"];
      } else if (valueType === "ENUM") {
        attr.values = [value as string];
      } else if (valueType === "REPEATED_ENUM") {
        attr.repeatedEnumValue = { setValues: value as string[] };
      } else if (valueType === "URL") {
        attr.uriValues = [{ uri: value as string }];
      }

      next.set(attributeId, attr);
      return next;
    });
  };

  // Get current value
  const getCurrentValue = (
    metadata: AttributeMetadata,
    existingValue: LocationAttribute | null,
  ): boolean | string | string[] => {
    const modified = modifiedAttributes.get(metadata.attributeId);
    const source = modified ?? existingValue;

    if (source !== null && source !== undefined) {
      if (metadata.valueType === "BOOL") {
        const val = source.values?.[0];
        return val === true || val === "true";
      } else if (metadata.valueType === "ENUM") {
        return source.values?.[0] ?? "";
      } else if (metadata.valueType === "REPEATED_ENUM") {
        return source.repeatedEnumValue?.setValues ?? [];
      } else if (metadata.valueType === "URL") {
        return source.uriValues?.[0]?.uri ?? "";
      }
    }

    if (metadata.valueType === "BOOL") return false;
    if (metadata.valueType === "REPEATED_ENUM") return [];
    return "";
  };

  const isAttributeConfigured = useCallback(
    (
      metadata: AttributeMetadata,
      existingValue: LocationAttribute | null,
    ): boolean => {
      const modified = modifiedAttributes.get(metadata.attributeId);
      const source = modified ?? existingValue;

      if (source === null || source === undefined) {
        return false;
      }

      if (metadata.valueType === "BOOL") {
        return true;
      }

      if (metadata.valueType === "ENUM") {
        return (source.values?.[0]?.toString().trim() ?? "") !== "";
      }

      if (metadata.valueType === "REPEATED_ENUM") {
        return (source.repeatedEnumValue?.setValues?.length ?? 0) > 0;
      }

      if (metadata.valueType === "URL") {
        return (source.uriValues?.[0]?.uri?.trim() ?? "") !== "";
      }

      return false;
    },
    [modifiedAttributes],
  );

  // Save changes
  const handleSave = async (): Promise<void> => {
    if (modifiedAttributes.size === 0) {
      toast.info(t("no_changes_to_save"));
      return;
    }

    const attributes = Array.from(modifiedAttributes.values()).map((attr) => ({
      ...attr,
      values: attr.values?.map((val) =>
        typeof val === "boolean" ? (val ? "true" : "false") : val,
      ),
    }));

    const result = await executeUpdate({ locationId, attributes });

    if (result?.success) {
      setModifiedAttributes(new Map());
      await loadAttributes();
    }
  };

  // Discard changes
  const handleDiscard = (): void => {
    setModifiedAttributes(new Map());
    toast.info(t("changes_discarded"));
  };

  // Stats (exclude Place page URLs to match displayed groups)
  const stats = useMemo(() => {
    const displayedGroups = groups.filter(
      (g) => g.groupName !== "Place page URLs",
    );
    const total = displayedGroups.reduce(
      (sum, g) => sum + g.attributes.length,
      0,
    );
    const set = displayedGroups.reduce(
      (sum, g) =>
        sum +
        g.attributes.filter(({ metadata, value }) =>
          isAttributeConfigured(metadata, value),
        ).length,
      0,
    );
    return { total, set, missing: total - set };
  }, [groups, isAttributeConfigured]);

  // Filter groups (exclude Place page URLs)
  const filteredGroups = useMemo(() => {
    return groups
      .filter((g) => g.groupName !== "Place page URLs")
      .map((group) => ({
        ...group,
        attributes: group.attributes.filter((attr) => {
          const matchesSearch = attr.metadata.displayName
            .toLowerCase()
            .includes(searchQuery.toLowerCase());
          const isSet = isAttributeConfigured(attr.metadata, attr.value);
          const matchesFilter =
            activeFilter === "all" ||
            (activeFilter === "set" && isSet) ||
            (activeFilter === "missing" && !isSet);
          return matchesSearch && matchesFilter;
        }),
      }))
      .filter((group) => group.attributes.length > 0);
  }, [groups, searchQuery, activeFilter, isAttributeConfigured]);

  // Loading state
  if (isLocationLoading) return <PageSkeleton />;

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <SectionHeader
          icon={Tags}
          title={t("business_attributes")}
          description={t("business_attributes_desc")}
        />

        {/* Save Button (sticky on changes) */}
        {modifiedAttributes.size > 0 && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={handleDiscard}
              className="border-zinc-700"
            >
              <X className="h-4 w-4 mr-2" />
              {t("discard")}
            </Button>
            <Button
              onClick={() => {
                void handleSave();
              }}
              isLoading={isUpdating}
              loadingText={t("saving")}
              className="bg-primary text-black hover:bg-primary/90"
            >
              <Save className="h-4 w-4 mr-2" />
              {modifiedAttributes.size > 1
                ? t("save_n_changes_plural", { count: modifiedAttributes.size })
                : t("save_n_changes", { count: modifiedAttributes.size })}
            </Button>
          </div>
        )}
      </div>

      {/* Stats Cards */}
      {stats.total > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <div className="p-4 rounded-xl border border-orange-500 bg-zinc-900/50">
            <p className="text-2xl font-bold text-white">{stats.total}</p>
            <p className="text-xs text-zinc-500">{t("total_attributes")}</p>
          </div>
          <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
            <p className="text-2xl font-bold text-emerald-400">{stats.set}</p>
            <p className="text-xs text-zinc-500">{t("configured")}</p>
          </div>
          <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5">
            <p className="text-2xl font-bold text-amber-400">{stats.missing}</p>
            <p className="text-xs text-zinc-500">{t("missing")}</p>
          </div>
        </div>
      )}

      {/* Filters */}
      {stats.total > 0 && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Search */}
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <Input
              type="search"
              placeholder={t("search_attributes")}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
              }}
              className="pl-10 bg-zinc-900/50 border-white/10"
            />
          </div>

          {/* Filter Tabs */}
          <div className="flex gap-1 p-1 bg-zinc-900/50 border border-orange-500 rounded-lg">
            {[
              { key: "all", label: t("all"), count: stats.total },
              { key: "set", label: t("set"), count: stats.set },
              { key: "missing", label: t("missing"), count: stats.missing },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveFilter(tab.key as typeof activeFilter)}
                className={cn(
                  "px-4 py-2 text-sm font-medium rounded-md transition-colors",
                  activeFilter === tab.key
                    ? "bg-white text-black"
                    : "text-zinc-400 hover:text-white",
                )}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Content */}
      {isFetching ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
          <p className="text-sm text-zinc-400">{t("loading_attributes")}</p>
        </div>
      ) : hasFetchError ? (
        <Card>
          <div className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-red-400 mb-4" />
            <p className="text-sm text-red-400 mb-4">{fetchError}</p>
            <Button
              variant="outline"
              onClick={() => {
                void loadAttributes();
              }}
              className="border-zinc-700"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              {t("retry")}
            </Button>
          </div>
        </Card>
      ) : !hasPrimaryCategoryId ? (
        <Card>
          <EmptyState
            icon={AlertCircle}
            title={t("no_category_set")}
            description={t("no_category_set_desc")}
          />
        </Card>
      ) : filteredGroups.length === 0 ? (
        <Card>
          <EmptyState
            icon={hasSearchQuery ? Search : Tags}
            title={hasSearchQuery ? t("no_results") : t("no_attributes")}
            description={
              hasSearchQuery
                ? t("no_attributes_match", { query: searchQuery })
                : t("no_attributes_available")
            }
            action={
              hasSearchQuery
                ? {
                    label: t("clear_search"),
                    onClick: () => setSearchQuery(""),
                  }
                : undefined
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredGroups.map((group, index) => (
            <AttributeGroupCard
              key={group.groupName}
              group={group}
              modifiedAttributes={modifiedAttributes}
              getCurrentValue={getCurrentValue}
              onAttributeChange={handleAttributeChange}
              defaultExpanded={index === 0}
              isAttributeConfigured={isAttributeConfigured}
            />
          ))}
        </div>
      )}

      {/* Info Card */}
      <Card className="p-4 border-blue-500/20 bg-blue-500/5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/10">
            <Tags className="h-5 w-5 text-blue-400" />
          </div>
          <div>
            <h4 className="font-medium text-white">
              {t("why_attributes_matter")}
            </h4>
            <p className="text-xs text-zinc-400 mt-1">
              {t("why_attributes_matter_desc")}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
