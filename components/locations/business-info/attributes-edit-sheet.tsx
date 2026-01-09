"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { useTranslations } from "next-intl";
import {
  Check,
  Loader2,
  ChevronDown,
  Settings2,
  Search,
  Save,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Car,
  CreditCard,
  Accessibility,
  Utensils,
  Flame,
  Lightbulb,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  getGroupedAttributes,
  updateLocationAttributes,
  type AttributeGroup,
  type AttributeMetadata,
  type LocationAttribute,
} from "@/app/actions/attributes";
import { useServerAction } from "@/hooks/use-server-action";

// Icon mapping for common attribute groups
const groupIcons: Record<string, React.ReactNode> = {
  Accessibility: <Accessibility className="h-4 w-4" />,
  Amenities: <Sparkles className="h-4 w-4" />,
  Children: <Sparkles className="h-4 w-4" />,
  Crowd: <Utensils className="h-4 w-4" />,
  "Dining options": <Utensils className="h-4 w-4" />,
  "From the business": <Sparkles className="h-4 w-4" />,
  Highlights: <Flame className="h-4 w-4" />,
  Offerings: <Utensils className="h-4 w-4" />,
  Parking: <Car className="h-4 w-4" />,
  Payments: <CreditCard className="h-4 w-4" />,
  "Place page URLs": <Sparkles className="h-4 w-4" />,
  Planning: <Sparkles className="h-4 w-4" />,
  "Popular for": <Flame className="h-4 w-4" />,
  "Service options": <Sparkles className="h-4 w-4" />,
  "Health & safety": <Sparkles className="h-4 w-4" />,
};

// Tips - keys for translation
const attributesTipsKeys = {
  best: ["attr_tip_fill_all", "attr_tip_update_seasonal"],
  risks: ["attr_tip_missing_ranking"],
};

interface AttributesEditSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locationId: string;
  categoryId: string | null;
  regionCode?: string;
}

// Tips Bubble Component
function TipsBubble({
  tipKeys,
  t,
}: {
  tipKeys: { best: string[]; risks: string[] };
  t: (key: string) => string;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="p-1 rounded-full hover:bg-amber-500/10 transition-colors group"
        >
          <Lightbulb className="h-3.5 w-3.5 text-amber-500 group-hover:text-amber-400" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="left"
        align="start"
        sideOffset={10}
        className="w-64 p-3 bg-zinc-900 border-zinc-700 shadow-xl"
      >
        <div className="space-y-2">
          <div className="space-y-1">
            <p className="text-[10px] font-semibold text-emerald-400 uppercase">
              {t("attr_best_practices")}
            </p>
            {tipKeys.best.map((tipKey, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <CheckCircle2 className="h-3 w-3 text-emerald-400 mt-0.5 shrink-0" />
                <p className="text-xs text-zinc-300">{t(tipKey)}</p>
              </div>
            ))}
          </div>
          <div className="space-y-1">
            <p className="text-[10px] font-semibold text-amber-400 uppercase">
              {t("attr_avoid")}
            </p>
            {tipKeys.risks.map((tipKey, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <AlertTriangle className="h-3 w-3 text-amber-400 mt-0.5 shrink-0" />
                <p className="text-xs text-zinc-300">{t(tipKey)}</p>
              </div>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function AttributesEditSheet({
  open,
  onOpenChange,
  locationId,
  categoryId,
  regionCode = "AE",
}: AttributesEditSheetProps) {
  const t = useTranslations("businessInfo");
  const [groups, setGroups] = useState<AttributeGroup[]>([]);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [modifiedAttributes, setModifiedAttributes] = useState<
    Map<string, LocationAttribute>
  >(new Map());
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "set" | "missing">("all");

  // Fetch attributes
  const {
    execute: executeFetch,
    isPending: isFetching,
    error: fetchError,
  } = useServerAction(getGroupedAttributes, {
    showSuccessToast: false,
    showErrorToast: false,
  });

  // Update attributes
  const { execute: executeUpdate, isPending: isUpdating } = useServerAction(
    updateLocationAttributes,
    {
      successMessage: t("attr_updated"),
    },
  );

  // Load attributes
  const loadAttributes = useCallback(async () => {
    if (!categoryId) return;

    const result = await executeFetch({
      locationId,
      categoryId,
      regionCode,
      languageCode: "en",
    });
    if (result?.success && result.data?.groups) {
      setGroups(result.data.groups);
      // Expand first group by default
      if (result.data.groups.length > 0) {
        setExpandedGroups(new Set([result.data.groups[0].groupName]));
      }
    }
  }, [executeFetch, locationId, categoryId, regionCode]);

  // Load attributes when sheet opens
  useEffect(() => {
    if (open && categoryId) {
      loadAttributes();
    }
  }, [open, categoryId, loadAttributes]);

  // Toggle group
  const toggleGroup = (groupName: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupName)) {
        next.delete(groupName);
      } else {
        next.add(groupName);
      }
      return next;
    });
  };

  // Handle attribute change
  const handleAttributeChange = (
    attributeId: string,
    valueType: string,
    value: boolean | string | string[],
  ) => {
    setModifiedAttributes((prev) => {
      const next = new Map(prev);

      const attr: LocationAttribute = {
        // Use metadata ID format: attributes/{attributeId}
        name: `attributes/${attributeId}`,
        valueType: valueType as LocationAttribute["valueType"],
      };

      if (valueType === "BOOL") {
        // Pass native boolean value, not stringified
        attr.values = [value as boolean];
      } else if (valueType === "ENUM") {
        attr.values = [value as string];
      } else if (valueType === "REPEATED_ENUM") {
        attr.repeatedEnumValue = {
          setValues: value as string[],
        };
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
  ) => {
    const modified = modifiedAttributes.get(metadata.attributeId);
    if (modified) {
      if (metadata.valueType === "BOOL") {
        const val = modified.values?.[0];
        return val === true || val === "true";
      } else if (metadata.valueType === "ENUM") {
        return modified.values?.[0] || "";
      } else if (metadata.valueType === "REPEATED_ENUM") {
        return modified.repeatedEnumValue?.setValues || [];
      } else if (metadata.valueType === "URL") {
        return modified.uriValues?.[0]?.uri || "";
      }
    }

    if (existingValue) {
      if (metadata.valueType === "BOOL") {
        const val = existingValue.values?.[0];
        return val === true || val === "true";
      } else if (metadata.valueType === "ENUM") {
        return existingValue.values?.[0] || "";
      } else if (metadata.valueType === "REPEATED_ENUM") {
        return existingValue.repeatedEnumValue?.setValues || [];
      } else if (metadata.valueType === "URL") {
        return existingValue.uriValues?.[0]?.uri || "";
      }
    }

    if (metadata.valueType === "BOOL") return false;
    if (metadata.valueType === "REPEATED_ENUM") return [];
    return "";
  };

  // Save changes
  const handleSave = async () => {
    if (modifiedAttributes.size === 0) {
      onOpenChange(false);
      return;
    }

    // Pass attributes as-is with native boolean values
    const attributes = Array.from(modifiedAttributes.values());

    const result = await executeUpdate({ locationId, attributes });

    if (result?.success) {
      setModifiedAttributes(new Map());
      await loadAttributes();
      onOpenChange(false);
    }
  };

  // Stats
  const stats = useMemo(() => {
    const total = groups.reduce((sum, g) => sum + g.attributes.length, 0);
    const set = groups.reduce(
      (sum, g) => sum + g.attributes.filter((a) => a.value !== null).length,
      0,
    );
    return { total, set, missing: total - set };
  }, [groups]);

  // Split groups: normalGroups (all except Place page URLs), urlGroup (Place page URLs only)
  const [normalGroups, _urlGroup] = useMemo(() => {
    const normal: AttributeGroup[] = [];
    let url: AttributeGroup | null = null;
    for (const group of groups) {
      if (group.groupName === "Place page URLs") {
        url = group;
      } else {
        normal.push(group);
      }
    }
    return [normal, url];
  }, [groups]);

  // Filtered normal groups
  const filteredGroups = useMemo(() => {
    return normalGroups
      .map((group) => ({
        ...group,
        attributes: group.attributes.filter((attr) => {
          // Search filter
          const matchesSearch =
            attr.metadata.displayName
              .toLowerCase()
              .includes(searchQuery.toLowerCase()) ||
            attr.metadata.groupDisplayName
              .toLowerCase()
              .includes(searchQuery.toLowerCase());
          // Tab filter
          const isSet = attr.value !== null;
          const matchesTab =
            activeTab === "all" ||
            (activeTab === "set" && isSet) ||
            (activeTab === "missing" && !isSet);
          return matchesSearch && matchesTab;
        }),
      }))
      .filter((group) => group.attributes.length > 0);
  }, [normalGroups, searchQuery, activeTab]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="bg-zinc-900 border-zinc-800 w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <div className="flex items-center gap-2">
            <Settings2 className="h-5 w-5 text-orange-500" />
            <SheetTitle className="text-white">{t("attr_title")}</SheetTitle>
            <TipsBubble tipKeys={attributesTipsKeys} t={t} />
          </div>
          <SheetDescription className="text-zinc-400">
            {t("attr_configured", { set: stats.set, total: stats.total })}
          </SheetDescription>
        </SheetHeader>

        {/* Progress Bar */}
        <div className="mt-4 mb-6">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-zinc-500">{t("attr_completion")}</span>
            <span className="text-orange-500 font-medium">
              {stats.total > 0
                ? Math.round((stats.set / stats.total) * 100)
                : 0}
              %
            </span>
          </div>
          <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-orange-500 to-amber-500 rounded-full transition-all duration-500"
              style={{
                width: `${stats.total > 0 ? (stats.set / stats.total) * 100 : 0}%`,
              }}
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-zinc-800/50 rounded-lg mb-4">
          {[
            { key: "all", label: t("attr_tab_all"), count: stats.total },
            { key: "set", label: t("attr_tab_set"), count: stats.set },
            {
              key: "missing",
              label: t("attr_tab_missing"),
              count: stats.missing,
            },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as typeof activeTab)}
              className={cn(
                "flex-1 py-2 px-3 text-xs font-medium rounded-md transition-colors",
                activeTab === tab.key
                  ? "bg-zinc-700 text-white"
                  : "text-zinc-500 hover:text-zinc-300",
              )}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <Input
            type="search"
            placeholder={t("attr_search_placeholder")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-zinc-800/50 border-zinc-700 text-white"
          />
        </div>

        {/* Content */}
        <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
          {isFetching ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-orange-500 mb-4" />
              <p className="text-sm text-zinc-400">{t("attr_loading")}</p>
            </div>
          ) : fetchError ? (
            <div className="flex flex-col items-center justify-center py-12">
              <AlertCircle className="h-12 w-12 text-red-400 mb-4" />
              <p className="text-sm text-red-400 mb-4">{fetchError}</p>
              <Button
                variant="outline"
                onClick={loadAttributes}
                className="border-zinc-700"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                {t("retry")}
              </Button>
            </div>
          ) : !categoryId ? (
            <div className="flex flex-col items-center justify-center py-12">
              <AlertCircle className="h-12 w-12 text-amber-400 mb-4" />
              <p className="text-sm text-zinc-400">{t("attr_no_category")}</p>
              <p className="text-xs text-zinc-500 mt-2">
                {t("attr_set_category_first")}
              </p>
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Sparkles className="h-12 w-12 text-zinc-600 mb-4" />
              <p className="text-sm text-zinc-400">{t("attr_not_found")}</p>
            </div>
          ) : (
            filteredGroups.map((group) => (
              <Collapsible
                key={group.groupName}
                open={expandedGroups.has(group.groupName)}
                onOpenChange={() => toggleGroup(group.groupName)}
              >
                <CollapsibleTrigger className="w-full">
                  <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-800/30 p-3 hover:border-zinc-700 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500/10 text-orange-500">
                        {groupIcons[group.groupName] || (
                          <Sparkles className="h-4 w-4" />
                        )}
                      </div>
                      <div className="text-left">
                        <h4 className="text-sm font-medium text-white">
                          {group.groupName}
                        </h4>
                        <p className="text-[11px] text-zinc-500">
                          {
                            group.attributes.filter((a) => a.value !== null)
                              .length
                          }{" "}
                          / {group.attributes.length} set
                        </p>
                      </div>
                    </div>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 text-zinc-500 transition-transform",
                        expandedGroups.has(group.groupName) && "rotate-180",
                      )}
                    />
                  </div>
                </CollapsibleTrigger>

                <CollapsibleContent>
                  <div className="mt-2 space-y-1.5 pl-1">
                    {group.attributes.map(({ metadata, value }) => (
                      <CompactAttributeItem
                        key={metadata.attributeId}
                        metadata={metadata}
                        value={getCurrentValue(metadata, value)}
                        isSet={value !== null}
                        isModified={modifiedAttributes.has(
                          metadata.attributeId,
                        )}
                        onChange={(newValue) =>
                          handleAttributeChange(
                            metadata.attributeId,
                            metadata.valueType,
                            newValue,
                          )
                        }
                        t={t}
                      />
                    ))}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            ))
          )}
        </div>

        {/* ...existing code... (no Place page URLs section) */}

        <SheetFooter className="mt-6 gap-3">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1 border-zinc-700 text-zinc-300 hover:bg-zinc-800"
          >
            {t("cancel")}
          </Button>
          <Button
            onClick={handleSave}
            isLoading={isUpdating}
            loadingText={t("saving")}
            className="flex-1 bg-orange-500 text-black hover:bg-orange-400"
          >
            <Save className="h-4 w-4 mr-2" />
            {modifiedAttributes.size > 0
              ? t("attr_save_changes", { count: modifiedAttributes.size })
              : t("attr_done")}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

// Export summary component for use in page
export function AttributesSummary({
  locationId,
  categoryId,
  regionCode = "AE",
  onManageClick,
}: {
  locationId: string;
  categoryId: string | null;
  regionCode?: string;
  onManageClick: () => void;
}) {
  const t = useTranslations("businessInfo");
  const [stats, setStats] = useState({ total: 0, set: 0 });
  const [sampleAttributes, setSampleAttributes] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const { execute } = useServerAction(getGroupedAttributes, {
    showSuccessToast: false,
    showErrorToast: false,
  });

  const loadStats = useCallback(async () => {
    if (!categoryId) return;

    setIsLoading(true);
    const result = await execute({
      locationId,
      categoryId,
      regionCode,
      languageCode: "en",
    });

    if (result?.success && result.data?.groups) {
      const allGroups = result.data.groups;
      const total = allGroups.reduce((sum, g) => sum + g.attributes.length, 0);
      const set = allGroups.reduce(
        (sum, g) => sum + g.attributes.filter((a) => a.value !== null).length,
        0,
      );
      setStats({ total, set });

      // Get sample attributes
      const samples: string[] = [];
      allGroups.forEach((group) => {
        group.attributes.forEach((attr) => {
          if (attr.value !== null && samples.length < 3) {
            // Clean up display name
            const name = attr.metadata.displayName
              .replace(/^Has /, "")
              .replace(/^Offers /, "")
              .replace(/^Is /, "");
            samples.push(name);
          }
        });
      });
      setSampleAttributes(samples);
    }
    setIsLoading(false);
  }, [execute, locationId, categoryId, regionCode]);

  useEffect(() => {
    if (categoryId) {
      loadStats();
    } else {
      setIsLoading(false);
    }
  }, [categoryId, loadStats]);

  if (isLoading) {
    return (
      <div className="bg-[#0A0A0A] border border-white/10 rounded-xl p-5">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-zinc-500" />
        </div>
      </div>
    );
  }

  if (!categoryId) {
    return (
      <div className="bg-[#0A0A0A] border border-white/10 rounded-xl p-5">
        <div className="flex items-center gap-3 text-zinc-500">
          <AlertCircle className="h-5 w-5" />
          <p className="text-sm">{t("attr_set_category_to_configure")}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="bg-[#0A0A0A] border border-white/10 rounded-xl p-5 hover:border-white/20 transition-colors cursor-pointer"
      onClick={onManageClick}
    >
      <div className="flex items-center gap-3 mb-4">
        <CheckCircle2 className="h-5 w-5 text-orange-500" />
        <span className="text-white font-medium">
          {t("attr_active", { count: stats.set })}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {sampleAttributes.map((attr, i) => (
          <span
            key={i}
            className="px-3 py-1.5 text-xs text-zinc-300 bg-zinc-800/50 border border-zinc-700/50 rounded-lg"
          >
            {attr}
          </span>
        ))}
        {stats.set > 3 && (
          <span className="px-3 py-1.5 text-xs text-orange-500 border border-orange-500/30 rounded-lg border-dashed">
            {t("attr_more", { count: stats.set - 3 })}
          </span>
        )}
      </div>
    </div>
  );
}

// Compact Attribute Item
interface CompactAttributeItemProps {
  metadata: AttributeMetadata;
  value: boolean | string | string[];
  isSet: boolean;
  isModified: boolean;
  onChange: (value: boolean | string | string[]) => void;
  t: (key: string, params?: Record<string, number>) => string;
}

function CompactAttributeItem({
  metadata,
  value,
  isSet,
  isModified,
  onChange,
  t,
}: CompactAttributeItemProps) {
  const [showOptions, setShowOptions] = useState(false);

  return (
    <div
      className={cn(
        "rounded-lg border p-2.5 transition-all",
        isModified
          ? "border-orange-500/30 bg-orange-500/5"
          : isSet
            ? "border-zinc-700/50 bg-zinc-800/30"
            : "border-zinc-800/50 bg-zinc-900/30",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {isSet || isModified ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
          ) : (
            <div className="h-3.5 w-3.5 rounded-full border border-zinc-600 shrink-0" />
          )}
          <span
            className={cn(
              "text-sm truncate",
              isSet || isModified ? "text-white" : "text-zinc-500",
            )}
          >
            {metadata.displayName}
          </span>
          {isModified && (
            <Badge
              variant="outline"
              className="text-[10px] border-orange-500/30 text-orange-500 px-1.5 py-0"
            >
              •
            </Badge>
          )}
        </div>

        {/* Value Control */}
        <div className="shrink-0">
          {metadata.valueType === "BOOL" && (
            <Switch
              checked={value as boolean}
              onCheckedChange={(checked) => onChange(checked)}
              className="data-[state=checked]:bg-orange-500 scale-90"
            />
          )}

          {metadata.valueType === "ENUM" && metadata.valueMetadata && (
            <Select
              value={(value as string) || "__not_set__"}
              onValueChange={(v) => onChange(v === "__not_set__" ? "" : v)}
            >
              <SelectTrigger className="w-[140px] h-8 bg-zinc-800/50 border-zinc-700 text-xs">
                <SelectValue placeholder={t("attr_select")} />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-zinc-700">
                <SelectItem value="__not_set__" className="text-xs">
                  {t("attr_not_set")}
                </SelectItem>
                {metadata.valueMetadata
                  .filter((opt) => opt.value && String(opt.value) !== "")
                  .map((opt) => (
                    <SelectItem
                      key={String(opt.value)}
                      value={String(opt.value)}
                      className="text-xs"
                    >
                      {opt.displayName}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          )}

          {metadata.valueType === "REPEATED_ENUM" && metadata.valueMetadata && (
            <Popover open={showOptions} onOpenChange={setShowOptions}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs border-zinc-700 bg-zinc-800/50"
                >
                  {t("attr_selected", { count: (value as string[]).length })}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-64 p-2 bg-zinc-900 border-zinc-700"
                align="end"
              >
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {metadata.valueMetadata
                    .filter((opt) => opt.value && String(opt.value) !== "")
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
                            "w-full flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-left transition-colors",
                            isSelected
                              ? "bg-orange-500/20 text-orange-300"
                              : "text-zinc-400 hover:bg-zinc-800",
                          )}
                        >
                          {isSelected ? (
                            <Check className="h-3 w-3 shrink-0" />
                          ) : (
                            <div className="w-3 h-3" />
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
              onChange={(e) => onChange(e.target.value)}
              placeholder={t("attr_url_placeholder")}
              className="w-[140px] h-8 bg-zinc-800/50 border-zinc-700 text-xs"
            />
          )}
        </div>
      </div>
    </div>
  );
}
