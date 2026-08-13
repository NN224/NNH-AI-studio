"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type React from "react";
import { useLocale } from "next-intl";
import { useDebounce } from "@/hooks/use-debounce";
import { Search, Loader2, MapPin, Star, X } from "lucide-react";
import { Input } from "@/components/ui/input";

export interface BusinessDetails {
  placeId: string;
  name: string;
  address: string;
  phone?: string;
  rating?: number;
  reviewCount?: number;
  photoCount?: number;
  hasWebsite?: boolean;
  hasHours?: boolean;
  website?: string;
  googleMapsUrl?: string;
  types?: string[];
  isOpen?: boolean;
}

interface Prediction {
  placeId: string;
  name: string;
  address: string;
}

interface BusinessAutocompleteProps {
  onSelect: (business: BusinessDetails) => void;
  onClear: () => void;
  placeholder?: string;
  selectedBusiness?: BusinessDetails | null;
}

export function BusinessAutocomplete({
  onSelect,
  onClear,
  placeholder = "Search for your business...",
  selectedBusiness,
}: BusinessAutocompleteProps): React.ReactElement {
  const locale = useLocale();
  const contentLocale = locale === "ar" ? "ar" : "en";
  const resolvedPlaceholder =
    placeholder === "Search for your business..."
      ? contentLocale === "ar"
        ? "ابحث عن اسم نشاطك التجاري..."
        : placeholder
      : placeholder;
  const [query, setQuery] = useState("");
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingDetails, setIsFetchingDetails] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isRateLimited, setIsRateLimited] = useState(false);

  const debouncedQuery = useDebounce(query, 300);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch predictions
  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setPredictions([]);
      setShowDropdown(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    fetch(
      `/api/places/business-autocomplete?query=${encodeURIComponent(debouncedQuery)}`,
    )
      .then(async (res) => ({
        status: res.status,
        data: (await res.json()) as { predictions?: Prediction[] },
      }))
      .then(({ status, data }) => {
        if (cancelled) return;
        // 429 means the shared search quota is spent — say so instead of
        // showing "no businesses found", which reads as a wrong answer.
        setIsRateLimited(status === 429);
        setPredictions(status === 429 ? [] : (data.predictions ?? []));
        setShowDropdown(true);
        setActiveIndex(-1);
      })
      .catch(() => {
        if (!cancelled) {
          setIsRateLimited(false);
          setPredictions([]);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return (): void => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent): void {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return (): void => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSelect = useCallback(
    async (prediction: Prediction) => {
      setShowDropdown(false);
      setQuery(prediction.name);
      setIsFetchingDetails(true);

      try {
        const res = await fetch(
          `/api/places/details?placeId=${encodeURIComponent(prediction.placeId)}`,
        );

        // An error body still parses as JSON — without this check a 429 or 404
        // would be handed to the audit as if it were the business itself.
        if (!res.ok) {
          throw new Error(`Place details request failed: ${res.status}`);
        }

        const details: BusinessDetails = await res.json();
        onSelect(details);
      } catch {
        // Only the two facts the prediction itself carries. Anything else
        // must stay undefined — a lookup that failed has not established that
        // this business lacks a website or opening hours.
        onSelect({
          placeId: prediction.placeId,
          name: prediction.name,
          address: prediction.address,
        });
      } finally {
        setIsFetchingDetails(false);
      }
    },
    [onSelect],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!showDropdown || predictions.length === 0) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) =>
          prev < predictions.length - 1 ? prev + 1 : 0,
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) =>
          prev > 0 ? prev - 1 : predictions.length - 1,
        );
      } else if (e.key === "Enter" && activeIndex >= 0) {
        e.preventDefault();
        void handleSelect(predictions[activeIndex]);
      } else if (e.key === "Escape") {
        setShowDropdown(false);
      }
    },
    [showDropdown, predictions, activeIndex, handleSelect],
  );

  const handleChange = useCallback(() => {
    setQuery("");
    setPredictions([]);
    onClear();
    setTimeout(() => inputRef.current?.focus(), 0);
  }, [onClear]);

  // Selected business card
  if (selectedBusiness) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h4 className="font-semibold text-white truncate">
              {selectedBusiness.name}
            </h4>
            <p className="text-sm text-zinc-400 mt-0.5 truncate">
              {selectedBusiness.address}
            </p>
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              {selectedBusiness.rating !== undefined &&
                selectedBusiness.rating !== null && (
                  <span className="flex items-center gap-1 text-sm">
                    <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
                    <span className="text-yellow-400 font-medium">
                      {selectedBusiness.rating}
                    </span>
                  </span>
                )}
              {selectedBusiness.reviewCount !== undefined &&
                selectedBusiness.reviewCount !== null && (
                  <span className="text-sm text-zinc-500">
                    {selectedBusiness.reviewCount.toLocaleString(locale)}{" "}
                    {contentLocale === "ar" ? "مراجعة" : "reviews"}
                  </span>
                )}
              {selectedBusiness.photoCount !== undefined &&
                selectedBusiness.photoCount !== null &&
                selectedBusiness.photoCount > 0 && (
                  <span className="text-sm text-zinc-500">
                    {selectedBusiness.photoCount}{" "}
                    {contentLocale === "ar" ? "صورة" : "photos"}
                  </span>
                )}
            </div>
          </div>
          <button
            onClick={handleChange}
            className="flex-shrink-0 text-xs text-orange-400 hover:text-orange-300 transition-colors font-medium mt-1"
          >
            Change
          </button>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 z-10">
          {isLoading || isFetchingDetails ? (
            <Loader2 className="w-4 h-4 text-zinc-500 animate-spin" />
          ) : (
            <Search className="w-4 h-4 text-zinc-500" />
          )}
        </div>
        <Input
          ref={inputRef}
          type="text"
          placeholder={resolvedPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (predictions.length > 0) setShowDropdown(true);
          }}
          className="bg-zinc-900/60 border-zinc-700 text-white placeholder:text-zinc-500 h-12 pl-10"
          autoComplete="off"
        />
        {query.length > 0 && (
          <button
            onClick={() => {
              setQuery("");
              setPredictions([]);
              setShowDropdown(false);
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {isFetchingDetails && (
        <div className="mt-2 flex items-center gap-2 text-sm text-zinc-400">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          {contentLocale === "ar"
            ? "جاري تحميل تفاصيل النشاط..."
            : "Fetching business details..."}
        </div>
      )}

      {showDropdown && !isFetchingDetails && (
        <div className="absolute z-50 w-full mt-1 rounded-xl border border-zinc-800 bg-zinc-900 shadow-xl overflow-hidden">
          {isRateLimited && !isLoading ? (
            <div className="px-4 py-3 text-sm text-amber-400">
              {contentLocale === "ar"
                ? "عدد كبير من عمليات البحث. جرّب بعد دقيقة."
                : "Too many searches right now. Please try again in a minute."}
            </div>
          ) : predictions.length === 0 &&
            !isLoading &&
            debouncedQuery.length >= 2 ? (
            <div className="px-4 py-3 text-sm text-zinc-500">
              {contentLocale === "ar"
                ? "لم يتم العثور على نشاطات مطابقة"
                : "No businesses found"}
            </div>
          ) : (
            predictions.map((p, index) => (
              <button
                key={p.placeId}
                onClick={() => void handleSelect(p)}
                className={`w-full flex items-start gap-3 px-4 py-3 text-left transition-colors ${
                  index === activeIndex
                    ? "bg-zinc-800/50"
                    : "hover:bg-zinc-800/30"
                }`}
              >
                <MapPin className="w-4 h-4 text-zinc-500 flex-shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-white truncate">
                    {p.name}
                  </div>
                  <div className="text-xs text-zinc-500 truncate">
                    {p.address}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
