"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Search, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";
import { useTranslations } from "next-intl";
import { logError } from "@/lib/logger";

// Search Command Dialog
export function SearchCommand({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}): React.JSX.Element {
  const t = useTranslations("header");
  const [query, setQuery] = useState("");
  interface SearchResult {
    id: string;
    name: string;
    type: "location" | "review";
  }
  const [results, setResults] = useState<{
    locations: SearchResult[];
    reviews: SearchResult[];
  }>({ locations: [], reviews: [] });
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setResults({ locations: [], reviews: [] });
      return;
    }

    const searchTimeout = setTimeout(() => {
      void (async (): Promise<void> => {
        setIsSearching(true);
        try {
          const supabase = createClient();
          const {
            data: { user },
          } = await supabase.auth.getUser();

          if (user) {
            // Search locations
            const { data: locations } = await supabase
              .from("locations")
              .select("id, location_name, address, average_rating")
              // Not-live profiles have no pages to open; the list explains them.
              .eq("is_live_on_google", true)
              .ilike("location_name", `%${query}%`)
              .limit(5);

            setResults({
              locations: (locations || []).map(
                (loc: {
                  id: string;
                  location_name: string;
                  address: unknown;
                  average_rating: unknown;
                }) => ({
                  id: loc.id,
                  name: loc.location_name,
                  type: "location" as const,
                }),
              ),
              reviews: [],
            });
          }
        } catch (error) {
          logError("Search error:", error);
        } finally {
          setIsSearching(false);
        }
      })();
    }, 300);

    return (): void => {
      clearTimeout(searchTimeout);
    };
  }, [query]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] p-0 gap-0 bg-ui-2 border-border">
        <DialogHeader className="sr-only">
          <DialogTitle>{t("search")}</DialogTitle>
        </DialogHeader>

        {/* Search Input */}
        <div className="flex items-center border-b border-border px-4">
          <Search className="h-4 w-4 text-ui-6" />
          <Input
            variant="bare"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search_locations")}
            className="flex-1 py-4 text-sm"
            autoFocus
          />
          {query && (
            <Button
              onClick={() => {
                setQuery("");
              }}
              variant="ghost"
              size="icon-xs"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Results */}
        <div className="max-h-[300px] overflow-y-auto p-2">
          {isSearching ? (
            <div className="flex items-center justify-center py-8 text-ui-6 text-sm">
              {t("searching")}
            </div>
          ) : query && results.locations.length === 0 ? (
            <div className="flex items-center justify-center py-8 text-ui-6 text-sm">
              {t("no_results")}
            </div>
          ) : results.locations.length > 0 ? (
            <div className="space-y-1">
              <p className="px-2 py-1.5 text-2xs font-medium text-ui-6 uppercase tracking-wider">
                {t("locations")}
              </p>
              {results.locations.map((location) => (
                <Link
                  key={location.id}
                  href={`/dashboard/locations/${location.id}/business-info`}
                  onClick={() => {
                    onOpenChange(false);
                  }}
                  className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-ui-12/5 transition-colors group"
                >
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Star className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-ui-12 truncate group-hover:text-primary transition-colors">
                      {location.name}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : !query ? (
            <div className="py-8 text-center">
              <p className="text-sm text-ui-6">{t("start_typing")}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {t("press_shortcut")}{" "}
                <kbd className="px-1.5 py-0.5 bg-ui-3 rounded text-2xs font-mono">
                  ⌘K
                </kbd>{" "}
                {t("anytime")}
              </p>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
