"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  X,
  Loader2,
  ChevronDown,
  ChevronRight,
  Car,
  CreditCard,
  Accessibility,
  Utensils,
  Flame,
  Sparkles,
  AlertCircle,
  Save,
  RefreshCw,
  Search,
  Globe,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Select,
  CustomSelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getGroupedAttributes,
  updateLocationAttributes,
  type AttributeGroup,
  type AttributeMetadata,
  type LocationAttribute,
} from "@/app/actions/attributes";
import { useServerAction } from "@/hooks/use-server-action";
import { useTranslations } from "next-intl";
import { logError } from '@/lib/logger/newrelic';

interface AttributesEditorProps {
  locationId: string;
  categoryId: string | null;
  regionCode?: string;
}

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
  "Place page URLs": <Globe className="h-4 w-4" />,
  Planning: <Sparkles className="h-4 w-4" />,
  "Popular for": <Flame className="h-4 w-4" />,
  "Service options": <Sparkles className="h-4 w-4" />,
  "Health & safety": <Sparkles className="h-4 w-4" />,
};

export function AttributesEditor({
  locationId,
  categoryId,
  regionCode = "AE",
}: AttributesEditorProps) {
  const t = useTranslations("attributes");
  const [groups, setGroups] = useState<AttributeGroup[]>([]);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [modifiedAttributes, setModifiedAttributes] = useState<
    Map<string, LocationAttribute>
  >(new Map());
  const [searchQuery, setSearchQuery] = useState("");

  // ✅ NEW: Use Safe Action hooks
  const {
    execute: executeFetch,
    isPending: isFetching,
    error: fetchError,
  } = useServerAction(getGroupedAttributes, {
    showSuccessToast: false,
    showErrorToast: false, // We'll handle error display manually
    onError: (error) => {
      logError("Failed to load attributes:", error);
    },
  });

  const { execute: executeUpdate, isPending: isUpdating } = useServerAction(
    updateLocationAttributes,
    {
      successMessage: "Attributes updated successfully!",
      onError: (error) => {
        // Handle specific Google API errors
        if (error.includes("Attribute not found")) {
          toast.error("Attribute not available", {
            description:
              "This attribute may not be available for your business category.",
          });
        } else if (error.includes("Invalid attribute value")) {
          toast.error("Invalid value", {
            description: "Please check your selections and try again.",
          });
        } else if (error.includes("Permission denied")) {
          toast.error("Permission denied", {
            description: "Please reconnect your Google account in Settings.",
          });
        } else {
          toast.error("Failed to update attributes", {
            description: error,
          });
        }
      },
    },
  );

  // Load attributes
  useEffect(() => {
    async function loadAttributes() {
      if (!categoryId) {
        return;
      }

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
    }

    loadAttributes();
  }, [locationId, categoryId, regionCode, executeFetch]);

  // Toggle group expansion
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

  // Handle attribute value change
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

  // Get current value for an attribute
  const getCurrentValue = (
    metadata: AttributeMetadata,
    existingValue: LocationAttribute | null,
  ) => {
    // Check if modified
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

    // Use existing value
    if (existingValue) {
      if (metadata.valueType === "BOOL") {
        // API returns actual boolean, not string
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

    // Default values
    if (metadata.valueType === "BOOL") return false;
    if (metadata.valueType === "REPEATED_ENUM") return [];
    return "";
  };

  // Save changes
  const handleSave = async () => {
    if (modifiedAttributes.size === 0) return;

    // Pass attributes as-is with native boolean values
    const attributes = Array.from(modifiedAttributes.values());
    const result = await executeUpdate({ locationId, attributes });

    if (result?.success) {
      setModifiedAttributes(new Map());
      // Reload attributes to show updated values
      const reloadResult = await executeFetch({
        locationId,
        categoryId: categoryId!,
        regionCode,
        languageCode: "en",
      });
      if (reloadResult?.success && reloadResult.data?.groups) {
        setGroups(reloadResult.data.groups);
      }
    }
  };

  // Filter groups based on search
  const filteredGroups = groups
    .map((group) => ({
      ...group,
      attributes: group.attributes.filter(
        (attr) =>
          attr.metadata.displayName
            .toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          attr.metadata.groupDisplayName
            .toLowerCase()
            .includes(searchQuery.toLowerCase()),
      ),
    }))
    .filter((group) => group.attributes.length > 0);

  // Count total and set attributes
  const totalAttributes = groups.reduce(
    (sum, g) => sum + g.attributes.length,
    0,
  );
  const setAttributes = groups.reduce(
    (sum, g) => sum + g.attributes.filter((a) => a.value !== null).length,
    0,
  );

  if (isFetching) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
        <p className="text-sm text-zinc-400">{t("loading_attributes")}</p>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <AlertCircle className="h-12 w-12 text-red-400 mb-4" />
        <p className="text-sm text-red-400 mb-4">{fetchError}</p>
        <Button
          variant="outline"
          onClick={() =>
            executeFetch({
              locationId,
              categoryId: categoryId!,
              regionCode,
              languageCode: "en",
            })
          }
          className="border-white/10"
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          {t("retry")}
        </Button>
      </div>
    );
  }

  if (!categoryId) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <AlertCircle className="h-12 w-12 text-amber-400 mb-4" />
        <p className="text-sm text-zinc-400">{t("no_category_set")}</p>
        <p className="text-xs text-zinc-500 mt-2">
          {t("no_category_set_desc")}
        </p>
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Sparkles className="h-12 w-12 text-zinc-600 mb-4" />
        <p className="text-sm text-zinc-400">{t("no_attributes_available")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">
            {t("business_attributes")}
          </h3>
          <p className="text-sm text-zinc-400">
            {setAttributes} / {totalAttributes} {t("set")}
          </p>
        </div>

        {modifiedAttributes.size > 0 && (
          <Button onClick={handleSave} disabled={isUpdating} className="gap-2">
            {isUpdating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {modifiedAttributes.size === 1
              ? t("save_n_changes", { count: modifiedAttributes.size })
              : t("save_n_changes_plural", { count: modifiedAttributes.size })}
          </Button>
        )}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
        <Input
          type="search"
          placeholder={t("search_attributes")}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 bg-zinc-900/50 border-white/10"
        />
      </div>

      {/* Attributes Groups */}
      <ScrollArea className="h-[500px] pr-4">
        <div className="space-y-3">
          {filteredGroups.map((group) => (
            <Collapsible
              key={group.groupName}
              open={expandedGroups.has(group.groupName)}
              onOpenChange={() => toggleGroup(group.groupName)}
            >
              <CollapsibleTrigger className="w-full">
                <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-zinc-900/50 p-4 hover:border-white/10 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      {groupIcons[group.groupName] || (
                        <Sparkles className="h-4 w-4" />
                      )}
                    </div>
                    <div className="text-left">
                      <h4 className="font-medium text-white">
                        {group.groupName}
                      </h4>
                      <p className="text-xs text-zinc-500">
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
                      "h-5 w-5 text-zinc-500 transition-transform",
                      expandedGroups.has(group.groupName) && "rotate-180",
                    )}
                  />
                </div>
              </CollapsibleTrigger>

              <CollapsibleContent>
                <div className="mt-2 space-y-2 pl-2">
                  {group.attributes.map(({ metadata, value }) => (
                    <AttributeItem
                      key={metadata.attributeId}
                      metadata={metadata}
                      value={getCurrentValue(metadata, value)}
                      isModified={modifiedAttributes.has(metadata.attributeId)}
                      onChange={(newValue) =>
                        handleAttributeChange(
                          metadata.attributeId,
                          metadata.valueType,
                          newValue,
                        )
                      }
                    />
                  ))}
                </div>
              </CollapsibleContent>
            </Collapsible>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

// Individual Attribute Item Component
interface AttributeItemProps {
  metadata: AttributeMetadata;
  value: boolean | string | string[];
  isModified: boolean;
  onChange: (value: boolean | string | string[]) => void;
}

function AttributeItem({
  metadata,
  value,
  isModified,
  onChange,
}: AttributeItemProps) {
  const t = useTranslations("attributes");
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div
      className={cn(
        "rounded-lg border p-3 transition-all",
        isModified
          ? "border-primary/30 bg-primary/5"
          : "border-white/[0.06] bg-zinc-900/30",
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-white truncate">
              {metadata.displayName}
            </span>
            {isModified && (
              <Badge
                variant="outline"
                className="text-xs border-primary/30 text-primary"
              >
                {t("modified")}
              </Badge>
            )}
          </div>
        </div>

        {/* Value Control */}
        <div className="flex-shrink-0 ml-4">
          {metadata.valueType === "BOOL" && (
            <Switch
              checked={value as boolean}
              onCheckedChange={(checked) => onChange(checked)}
            />
          )}

          {metadata.valueType === "ENUM" && metadata.valueMetadata && (
            <Select
              value={(value as string) || "__not_set__"}
              onValueChange={(v) => onChange(v === "__not_set__" ? "" : v)}
            >
              <SelectTrigger className="w-[180px] bg-zinc-800 border-white/10">
                <SelectValue placeholder={t("select")} />
              </SelectTrigger>
              <CustomSelectContent>
                <SelectItem value="__not_set__">{t("not_set")}</SelectItem>
                {metadata.valueMetadata
                  .filter(
                    (option) =>
                      option.value !== undefined &&
                      option.value !== null &&
                      String(option.value) !== "",
                  )
                  .map((option) => (
                    <SelectItem
                      key={String(option.value)}
                      value={String(option.value)}
                    >
                      {option.displayName}
                    </SelectItem>
                  ))}
              </CustomSelectContent>
            </Select>
          )}

          {metadata.valueType === "REPEATED_ENUM" && metadata.valueMetadata && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="gap-2 border-white/10"
            >
              {(value as string[]).length} selected
              <ChevronRight
                className={cn(
                  "h-4 w-4 transition-transform",
                  isExpanded && "rotate-90",
                )}
              />
            </Button>
          )}

          {metadata.valueType === "URL" && (
            <Input
              type="url"
              value={value as string}
              onChange={(e) => onChange(e.target.value)}
              placeholder={t("enter_url")}
              className="w-[200px] bg-zinc-800 border-white/10"
            />
          )}
        </div>
      </div>

      {/* Expanded options for REPEATED_ENUM */}
      <AnimatePresence>
        {isExpanded &&
          metadata.valueType === "REPEATED_ENUM" &&
          metadata.valueMetadata && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-3 pt-3 border-t border-white/[0.06] grid grid-cols-2 gap-2">
                {metadata.valueMetadata
                  .filter(
                    (option) =>
                      option.value !== undefined &&
                      option.value !== null &&
                      String(option.value) !== "",
                  )
                  .map((option) => {
                    const optionValue = String(option.value);
                    const isSelected = (value as string[]).includes(
                      optionValue,
                    );
                    return (
                      <button
                        key={optionValue}
                        onClick={() => {
                          const current = value as string[];
                          if (isSelected) {
                            onChange(current.filter((v) => v !== optionValue));
                          } else {
                            onChange([...current, optionValue]);
                          }
                        }}
                        className={cn(
                          "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-all text-left",
                          isSelected
                            ? "bg-primary/20 text-primary border border-primary/30"
                            : "bg-zinc-800/50 text-zinc-400 border border-white/[0.06] hover:bg-zinc-800",
                        )}
                      >
                        {isSelected ? (
                          <Check className="h-4 w-4 flex-shrink-0" />
                        ) : (
                          <X className="h-4 w-4 flex-shrink-0 opacity-0" />
                        )}
                        <span className="truncate">{option.displayName}</span>
                      </button>
                    );
                  })}
              </div>
            </motion.div>
          )}
      </AnimatePresence>
    </div>
  );
}
