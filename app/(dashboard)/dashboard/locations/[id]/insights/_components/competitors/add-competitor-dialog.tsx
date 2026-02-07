"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import { searchForCompetitors, addCompetitor } from "@/app/actions/competitors";
import { cn } from "@/lib/utils";
import { logError } from "@/lib/logger/newrelic";

interface PlaceResult {
  id: string;
  displayName: { text: string };
  rating?: number;
  userRatingCount?: number;
  formattedAddress?: string;
}

interface AddCompetitorDialogProps {
  locationId: string;
  onSuccess?: () => void;
  disabled?: boolean;
}

export function AddCompetitorDialog({
  locationId,
  onSuccess,
  disabled = false,
}: AddCompetitorDialogProps): React.JSX.Element {
  const t = useTranslations("insights");
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);

  const trimmedSearchQuery = searchQuery.trim();
  const hasSearchQuery = trimmedSearchQuery !== "";
  const hasSelectedPlaceId = selectedPlaceId !== null && selectedPlaceId !== "";

  const handleSearch = async (): Promise<void> => {
    const query = trimmedSearchQuery;
    if (query === "") return;

    setIsSearching(true);
    setResults([]);
    setSelectedPlaceId(null);

    try {
      const result = await searchForCompetitors({ locationId, query });
      if (result.success && result.data !== null && result.data !== undefined) {
        const found = result.data.competitors ?? [];
        setResults(found);
        if (found.length === 0) {
          toast.info(t("competitors_search_no_results"));
        }
      } else {
        toast.error(result.error ?? t("competitors_search_failed"));
      }
    } catch (error) {
      logError("[AddCompetitorDialog] search error", error);
      toast.error(t("competitors_search_error"));
    } finally {
      setIsSearching(false);
    }
  };

  const handleAdd = async (): Promise<void> => {
    if (selectedPlaceId === null) return;
    const selected = results.find((r) => r.id === selectedPlaceId);
    if (selected === undefined) return;

    setIsAdding(true);
    try {
      const result = await addCompetitor({
        locationId,
        placeId: selectedPlaceId,
        name: selected.displayName.text,
      });

      const isAdded = result.success && result.data?.success === true;
      if (isAdded) {
        toast.success(t("competitor_added_success"));
        setOpen(false);
        setSearchQuery("");
        setResults([]);
        setSelectedPlaceId(null);
        onSuccess?.();
      } else {
        const errorMsg = result.error ?? "";
        if (errorMsg.includes("Maximum 10")) {
          toast.error(t("competitor_limit_reached"));
        } else {
          toast.error(errorMsg !== "" ? errorMsg : t("competitor_add_failed"));
        }
      }
    } catch (error) {
      logError("[AddCompetitorDialog] add error", error);
      toast.error(t("competitor_add_failed"));
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-2" disabled={disabled}>
          <Plus className="h-4 w-4" />
          {t("add_competitor")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{t("track_new_competitor")}</DialogTitle>
          <DialogDescription>
            {t("track_new_competitor_desc")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="flex gap-2">
            <Input
              placeholder={t("competitors_search_placeholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleSearch();
                }
              }}
              disabled={isSearching || isAdding}
            />
            <Button
              onClick={() => {
                void handleSearch();
              }}
              disabled={isSearching || isAdding || !hasSearchQuery}
            >
              {isSearching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
            </Button>
          </div>

          <div className="max-h-[300px] overflow-y-auto space-y-2 border rounded-md p-2">
            {results.length === 0 && !isSearching ? (
              <div className="text-center text-muted-foreground text-sm py-8">
                {t("competitors_search_results_placeholder")}
              </div>
            ) : null}

            {results.map((place) => (
              <div
                key={place.id}
                role="button"
                tabIndex={0}
                aria-selected={selectedPlaceId === place.id}
                className={cn(
                  "flex items-start gap-3 p-3 rounded-md cursor-pointer transition-colors border",
                  selectedPlaceId === place.id
                    ? "bg-primary/5 border-primary"
                    : "hover:bg-accent border-transparent",
                )}
                onClick={() => setSelectedPlaceId(place.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedPlaceId(place.id);
                  }
                }}
              >
                <div className="flex-1">
                  <div className="font-medium">{place.displayName.text}</div>
                  <div className="text-sm text-muted-foreground line-clamp-1">
                    {place.formattedAddress}
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                    <span className="flex items-center">
                      ⭐ {place.rating ?? "N/A"}
                    </span>
                    <span>•</span>
                    <span>
                      {place.userRatingCount ?? 0} {t("competitors_reviews")}
                    </span>
                  </div>
                </div>
                {selectedPlaceId === place.id && (
                  <Check className="h-4 w-4 text-primary mt-1" />
                )}
              </div>
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isAdding}
          >
            {t("cancel")}
          </Button>
          <Button
            onClick={() => {
              void handleAdd();
            }}
            disabled={!hasSelectedPlaceId || isAdding}
          >
            {isAdding && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {t("add_selected_competitor")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
