"use client";

import type React from "react";
import { useState, useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Check, ChevronsUpDown, Search, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useDebounce } from "@/hooks/use-debounce";
import { searchCategoriesAction } from "@/app/actions/search";
import { logError } from "@/lib/logger";

interface Category {
  name: string; // e.g., "gcid:restaurant"
  displayName: string; // e.g., "Restaurant"
}

interface CategorySearchProps {
  /** Ties the visible Label to the combobox button. */
  id?: string;
  value?: { displayName: string; categoryId: string } | null;
  onChange: (
    category: { displayName: string; categoryId: string } | null,
  ) => void;
  regionCode?: string;
  languageCode?: string;
  disabled?: boolean;
  suggestedCategories?: Array<{ name: string; displayName: string }>;
}

export function CategorySearch({
  id,
  value,
  onChange,
  regionCode = "AE",
  languageCode = "en",
  disabled = false,
  suggestedCategories = [],
}: CategorySearchProps): React.JSX.Element {
  const t = useTranslations("categories");
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  // Fetch categories using server action
  const fetchCategories = useCallback(
    async (query: string) => {
      if (!query || query.length < 2) {
        setCategories([]);
        return;
      }

      setIsLoading(true);
      try {
        const result = await searchCategoriesAction({
          search: query,
          regionCode,
          languageCode,
        });

        if (
          result.success &&
          result.data !== null &&
          result.data !== undefined
        ) {
          setCategories(result.data.categories ?? []);
        } else {
          setCategories([]);
        }
      } catch (error) {
        logError("Failed to fetch categories:", error);
        setCategories([]);
      } finally {
        setIsLoading(false);
      }
    },
    [regionCode, languageCode],
  );

  // Fetch when search changes
  useEffect(() => {
    void fetchCategories(debouncedSearch);
  }, [debouncedSearch, fetchCategories]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          // shortcut: Radix asChild overwrites Button's data-slot; drop once Button spreads props first.
          data-slot="button"
          className={cn(
            "h-10 w-full justify-between text-start font-normal",
            !value && "text-muted-foreground",
          )}
        >
          <span className="truncate">
            {value?.displayName ?? t("select_category")}
          </span>
          <ChevronsUpDown className="ms-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] min-w-[280px] p-0"
        align="start"
      >
        {suggestedCategories.length > 0 && search.length === 0 && (
          <div className="p-3 border-b border-border">
            <p className="text-2xs uppercase font-bold text-ui-6 mb-2 tracking-wider">
              {t("suggested_categories")}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {suggestedCategories.map((cat) => (
                <Button
                  key={cat.name}
                  variant="outline"
                  size="xs"
                  onClick={() => {
                    onChange({
                      displayName: cat.displayName,
                      categoryId: cat.name,
                    });
                    setOpen(false);
                  }}
                >
                  {cat.displayName}
                </Button>
              ))}
            </div>
          </div>
        )}
        <Command className="bg-transparent">
          <div className="flex items-center border-b border-border px-3">
            <Search className="me-2 h-4 w-4 shrink-0 opacity-50" />
            <Input
              variant="bare"
              placeholder={t("search_categories")}
              aria-label={t("search_categories")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 w-full py-3 text-sm"
            />
            {isLoading && (
              <Loader2 className="h-4 w-4 animate-spin opacity-50" />
            )}
          </div>
          <CommandList>
            {!isLoading && search.length >= 2 && categories.length === 0 && (
              <CommandEmpty>{t("no_categories_found")}</CommandEmpty>
            )}
            {search.length < 2 && (
              <p className="p-4 text-sm text-ui-6 text-center">
                {t("type_to_search")}
                <br />
                <span className="text-xs text-muted-foreground">
                  {t("search_hint")}
                </span>
              </p>
            )}
            {categories.length > 0 && (
              <CommandGroup>
                {categories.map((category) => (
                  <CommandItem
                    key={category.name}
                    value={category.displayName}
                    onSelect={() => {
                      onChange({
                        displayName: category.displayName,
                        categoryId: category.name,
                      });
                      setOpen(false);
                      setSearch("");
                    }}
                    className="cursor-pointer"
                  >
                    <Check
                      className={cn(
                        "me-2 h-4 w-4",
                        value?.categoryId === category.name
                          ? "opacity-100 text-foreground"
                          : "opacity-0",
                      )}
                    />
                    <span>{category.displayName}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
