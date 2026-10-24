"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslations } from "next-intl";
import { useDebounce } from "@/hooks/use-debounce";
import type { VenueCheckResponse } from "@/app/api/places/venue-check/route";
import { VenueCheckResult } from "./venue-check-result";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Loader2, AlertCircle } from "lucide-react";

interface Prediction {
  placeId: string;
  name: string;
  address: string;
}

type CheckStatus = "idle" | "loading" | "result" | "error";

interface VenueCheckProps {
  /** Told when the result card appears or goes away, so a hero can give it the full width. */
  onResultChange?: (shown: boolean) => void;
}

export function VenueCheck({
  onResultChange,
}: VenueCheckProps = {}): React.JSX.Element {
  const t = useTranslations("landing_v2.check");

  const [query, setQuery] = useState("");
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [status, setStatus] = useState<CheckStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VenueCheckResponse | null>(null);

  const debouncedQuery = useDebounce(query, 250);

  useEffect(() => {
    onResultChange?.(status === "result");
  }, [status, onResultChange]);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch autocomplete predictions
  useEffect(() => {
    if (status !== "idle" && status !== "error") return;

    const trimmed = debouncedQuery.trim();
    if (trimmed.length < 2) {
      setPredictions([]);
      setIsOpen(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);

    fetch(
      `/api/places/business-autocomplete?query=${encodeURIComponent(trimmed)}`,
    )
      .then(async (res) => {
        if (!res.ok) throw new Error("Autocomplete request failed");
        return res.json() as Promise<{ predictions?: Prediction[] }>;
      })
      .then((data) => {
        if (cancelled) return;
        const results = (data.predictions ?? []).slice(0, 5);
        setPredictions(results);
        setIsOpen(results.length > 0);
        setActiveIndex(-1);
      })
      .catch(() => {
        if (!cancelled) {
          setPredictions([]);
          setIsOpen(false);
        }
      })
      .finally(() => {
        if (!cancelled) setIsSearching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, status]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent): void {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSelect = useCallback(
    async (prediction: Prediction) => {
      setIsOpen(false);
      setQuery(prediction.name);
      setStatus("loading");
      setError(null);

      try {
        const res = await fetch(
          `/api/places/venue-check?placeId=${encodeURIComponent(prediction.placeId)}`,
        );

        if (!res.ok) {
          throw new Error(`Venue check failed: ${res.status}`);
        }

        setResult((await res.json()) as VenueCheckResponse);
        setStatus("result");
      } catch {
        setError(t("error_reach_google"));
        setStatus("error");
      }
    },
    [t],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (!isOpen || predictions.length === 0) return;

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
      } else if (e.key === "Enter") {
        if (activeIndex >= 0 && activeIndex < predictions.length) {
          e.preventDefault();
          const selected = predictions[activeIndex];
          if (selected) {
            void handleSelect(selected);
          }
        }
      } else if (e.key === "Escape") {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    },
    [isOpen, predictions, activeIndex, handleSelect],
  );

  const handleReset = useCallback(() => {
    setStatus("idle");
    setQuery("");
    setPredictions([]);
    setResult(null);
    setError(null);
    setIsOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  }, []);

  return (
    <div
      ref={containerRef}
      id="venue-check"
      className={`w-full relative scroll-mt-32 ${status === "result" ? "" : "max-w-xl"}`}
    >
      <AnimatePresence mode="wait">
        {status === "loading" && (
          <motion.div
            key="loading-skeleton"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="w-full"
          >
            <Card
              size="compact"
              className="relative w-full overflow-hidden p-6 backdrop-blur-md"
            >
              {/* Shimmer overlay */}
              <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-ui-12/[0.05] to-transparent pointer-events-none" />

              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2.5 flex-1">
                  <div className="h-6 w-3/4 rounded-lg bg-ui-12/10 animate-pulse" />
                  <div className="h-4 w-1/2 rounded-md bg-ui-12/5 animate-pulse" />
                  <div className="h-4 w-1/3 rounded-md bg-ui-12/5 animate-pulse" />
                </div>
                <div className="h-20 w-20 rounded-full bg-ui-12/10 shrink-0 animate-pulse" />
              </div>

              <div className="mt-6 space-y-3 pt-6 border-t border-ui-12/5">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="h-5 w-5 rounded-full bg-ui-12/10 shrink-0 animate-pulse" />
                    <div className="h-4 w-4/5 rounded-md bg-ui-12/5 animate-pulse" />
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-4 flex gap-3">
                <div className="h-11 w-36 rounded-xl bg-ui-12/10 animate-pulse" />
                <div className="h-11 w-24 rounded-xl bg-ui-12/5 animate-pulse" />
              </div>
            </Card>
          </motion.div>
        )}

        {status === "result" && result && (
          <motion.div
            key="result-card"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          >
            <VenueCheckResult result={result} onReset={handleReset} />
          </motion.div>
        )}

        {(status === "idle" || status === "error") && (
          <div key="idle-input" className="w-full">
            <div className="relative">
              {/* Google G icon */}
              <div
                className="absolute start-4 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center"
                aria-hidden="true"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
              </div>

              {/* Combobox Input */}
              <Input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={isOpen}
                aria-controls="venue-autocomplete-list"
                aria-activedescendant={
                  activeIndex >= 0 ? `venue-option-${activeIndex}` : undefined
                }
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (error) setError(null);
                }}
                onKeyDown={handleKeyDown}
                onFocus={() => {
                  if (predictions.length > 0) setIsOpen(true);
                }}
                placeholder={t("placeholder")}
                className="h-14 w-full ps-12 pe-10 text-base text-ui-12"
              />

              {/* Loading spinner in input */}
              {isSearching && (
                <div className="absolute end-4 top-1/2 -translate-y-1/2 text-ui-6">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              )}

              {/* Autocomplete Dropdown */}
              {isOpen && predictions.length > 0 && (
                <ul
                  id="venue-autocomplete-list"
                  role="listbox"
                  aria-label={t("venue_suggestions")}
                  className="absolute top-full start-0 end-0 mt-2 z-50 rounded-2xl border border-ui-12/10 bg-ui-2/95 backdrop-blur-xl shadow-2xl overflow-hidden py-1 max-h-80 overflow-y-auto"
                >
                  {predictions.map((p, idx) => (
                    <li
                      key={p.placeId}
                      id={`venue-option-${idx}`}
                      role="option"
                      aria-selected={idx === activeIndex}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => void handleSelect(p)}
                      className={`px-4 py-3 cursor-pointer text-start transition-colors flex flex-col justify-center ${
                        idx === activeIndex
                          ? "bg-ui-12/[0.08]"
                          : "hover:bg-ui-12/[0.04]"
                      }`}
                    >
                      <span className="font-semibold text-ui-12 text-sm line-clamp-1">
                        {p.name}
                      </span>
                      <span className="text-xs text-ui-7 line-clamp-1 mt-0.5">
                        {p.address}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Muted line under input */}
            <div className="mt-2.5 ps-1 text-xs text-ui-6 flex items-center gap-1.5">
              <span>{t("subtext")}</span>
            </div>

            {/* Gentle error message */}
            {error && (
              <Card
                size="compact"
                className="mt-3 flex-row items-center gap-2 border-danger-border/20 bg-danger-bg/10 p-3 text-xs text-danger"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </Card>
            )}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
