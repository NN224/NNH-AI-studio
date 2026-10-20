"use client";

import type React from "react";
import { useState, useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Check, ChevronsUpDown, Search, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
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
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            "h-10 w-full justify-between border-amber-500/20 bg-zinc-900/50 text-start font-normal hover:bg-zinc-900",
            !value && "text-zinc-500",
          )}
        >
          <span className="truncate">
            {value?.displayName ?? t("select_category")}
          </span>
          <ChevronsUpDown className="ms-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[400px] p-0 bg-zinc-900 border-zinc-800"
        align="start"
      >
        {suggestedCategories.length > 0 && search.length === 0 && (
          <div className="p-3 border-b border-zinc-800">
            <p className="text-[10px] uppercase font-bold text-zinc-500 mb-2 tracking-wider">
              {t("suggested_categories")}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {suggestedCategories.map((cat) => (
                <button
                  key={cat.name}
                  onClick={() => {
                    onChange({
                      displayName: cat.displayName,
                      categoryId: cat.name,
                    });
                    setOpen(false);
                  }}
                  className="px-2 py-1 rounded-md bg-zinc-800 hover:bg-amber-500/10 hover:text-amber-500 border border-zinc-700 hover:border-amber-500/50 text-[11px] transition-all duration-200"
                >
                  {cat.displayName}
                </button>
              ))}
            </div>
          </div>
        )}
        <Command className="bg-transparent">
          <div className="flex items-center border-b border-zinc-800 px-3">
            <Search className="me-2 h-4 w-4 shrink-0 opacity-50" />
            <input
              placeholder={t("search_categories")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex h-11 w-full bg-transparent py-3 text-sm outline-none placeholder:text-zinc-500"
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
              <p className="p-4 text-sm text-zinc-500 text-center">
                {t("type_to_search")}
                <br />
                <span className="text-xs text-zinc-600">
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
                    className="cursor-pointer hover:bg-zinc-800"
                  >
                    <Check
                      className={cn(
                        "me-2 h-4 w-4",
                        value?.categoryId === category.name
                          ? "opacity-100 text-primary"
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
