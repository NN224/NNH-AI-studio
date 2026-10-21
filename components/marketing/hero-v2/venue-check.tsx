"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type React from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslations } from "next-intl";
import { useDebounce } from "@/hooks/use-debounce";
import { inspectBusiness, calculateScore } from "@/lib/gbp-audit/scoring";
import {
  Star,
  Check,
  X,
  MapPin,
  ArrowRight,
  Loader2,
  AlertCircle,
} from "lucide-react";

interface Prediction {
  placeId: string;
  name: string;
  address: string;
}

interface PlaceDetails {
  placeId: string;
  name: string;
  address: string;
  phone?: string | null;
  rating?: number | null;
  reviewCount?: number | null;
  photoCount?: number;
  hasWebsite?: boolean;
  hasHours?: boolean;
  website?: string | null;
  googleMapsUrl?: string | null;
  types?: string[];
  isOpen?: boolean | null;
}

type CheckStatus = "idle" | "loading" | "result" | "error";

export function VenueCheck(): React.JSX.Element {
  const t = useTranslations("landing_v2.check");

  const [query, setQuery] = useState("");
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [status, setStatus] = useState<CheckStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<PlaceDetails | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [animatedScore, setAnimatedScore] = useState(0);

  const debouncedQuery = useDebounce(query, 250);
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

    fetch(`/api/places/business-autocomplete?query=${encodeURIComponent(trimmed)}`)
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

  // Animate score counter
  useEffect(() => {
    if (score === null || status !== "result") {
      setAnimatedScore(0);
      return;
    }

    const duration = 1000;
    const startTime = performance.now();
    let frameId: number;

    const animate = (currentTime: number): void => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOutQuad = 1 - (1 - progress) * (1 - progress);
      setAnimatedScore(Math.round(easeOutQuad * score));

      if (progress < 1) {
        frameId = requestAnimationFrame(animate);
      }
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [score, status]);

  const handleSelect = useCallback(async (prediction: Prediction) => {
    setIsOpen(false);
    setQuery(prediction.name);
    setStatus("loading");
    setError(null);

    try {
      const res = await fetch(
        `/api/places/details?placeId=${encodeURIComponent(prediction.placeId)}`,
      );

      if (!res.ok) {
        throw new Error(`Details request failed: ${res.status}`);
      }

      const data: PlaceDetails = await res.json();
      const inspection = inspectBusiness({
        rating: data.rating,
        reviewCount: data.reviewCount,
        photoCount: data.photoCount,
        hasHours: data.hasHours,
        website: data.website,
        categories: data.types,
      });

      const calculated = calculateScore(inspection) ?? 0;

      setDetails(data);
      setScore(calculated);
      setStatus("result");
    } catch {
      setError(t("error_reach_google"));
      setStatus("error");
    }
  }, [t]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (!isOpen || predictions.length === 0) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (prev < predictions.length - 1 ? prev + 1 : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : predictions.length - 1));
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
    setDetails(null);
    setScore(null);
    setError(null);
    setIsOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  }, []);

  const circleRadius = 32;
  const circumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset =
    circumference - (animatedScore / 100) * circumference;

  const scoreStrokeColor =
    (score ?? 0) >= 80
      ? "stroke-emerald-400"
      : (score ?? 0) >= 50
        ? "stroke-amber-400"
        : "stroke-red-400";

  const scoreTextColor =
    (score ?? 0) >= 80
      ? "text-emerald-400"
      : (score ?? 0) >= 50
        ? "text-amber-400"
        : "text-red-400";

  return (
    <div ref={containerRef} className="w-full max-w-xl relative">
      <AnimatePresence mode="wait">
        {status === "loading" && (
          <motion.div
            key="loading-skeleton"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="w-full rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-md relative overflow-hidden"
          >
            {/* Shimmer overlay */}
            <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/[0.05] to-transparent pointer-events-none" />

            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2.5 flex-1">
                <div className="h-6 w-3/4 rounded-lg bg-white/10 animate-pulse" />
                <div className="h-4 w-1/2 rounded-md bg-white/5 animate-pulse" />
                <div className="h-4 w-1/3 rounded-md bg-white/5 animate-pulse" />
              </div>
              <div className="h-20 w-20 rounded-full bg-white/10 shrink-0 animate-pulse" />
            </div>

            <div className="mt-6 space-y-3 pt-6 border-t border-white/5">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="h-5 w-5 rounded-full bg-white/10 shrink-0 animate-pulse" />
                  <div className="h-4 w-4/5 rounded-md bg-white/5 animate-pulse" />
                </div>
              ))}
            </div>

            <div className="mt-6 pt-4 flex gap-3">
              <div className="h-11 w-36 rounded-xl bg-white/10 animate-pulse" />
              <div className="h-11 w-24 rounded-xl bg-white/5 animate-pulse" />
            </div>
          </motion.div>
        )}

        {status === "result" && details && (
          <motion.div
            key="result-card"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="w-full rounded-2xl border border-white/10 bg-zinc-900/80 p-6 md:p-7 backdrop-blur-xl shadow-2xl relative"
          >
            {/* Card Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <h3 className="text-xl md:text-2xl font-bold text-white tracking-tight truncate">
                  {details.name}
                </h3>
                <div className="flex items-center gap-1.5 text-xs text-zinc-400 mt-1">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                  <span className="truncate">{details.address}</span>
                </div>

                {/* Rating & Reviews */}
                <div className="flex items-center gap-1 mt-2.5">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((starIndex) => {
                      const rating = details.rating ?? 0;
                      const isFilled = starIndex <= Math.round(rating);
                      return (
                        <Star
                          key={starIndex}
                          className={`h-4 w-4 ${
                            isFilled
                              ? "text-amber-400 fill-amber-400"
                              : "text-zinc-700 fill-zinc-800"
                          }`}
                          aria-hidden="true"
                        />
                      );
                    })}
                  </div>
                  {details.rating !== null && details.rating !== undefined && (
                    <span className="text-sm font-semibold text-white ms-1">
                      {details.rating.toFixed(1)}
                    </span>
                  )}
                  <span className="text-xs text-zinc-400 ms-1">
                    {details.reviewCount !== null && details.reviewCount !== undefined
                      ? `(${details.reviewCount})`
                      : t("no_reviews")}
                  </span>
                </div>
              </div>

              {/* Score Ring */}
              <div className="flex flex-col items-center justify-center shrink-0">
                <div className="relative w-20 h-20 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 80 80">
                    <circle
                      cx="40"
                      cy="40"
                      r={circleRadius}
                      className="stroke-zinc-800"
                      strokeWidth="6"
                      fill="transparent"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r={circleRadius}
                      className={`transition-all duration-300 ease-out ${scoreStrokeColor}`}
                      strokeWidth="6"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      fill="transparent"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className={`text-xl font-bold tracking-tight ${scoreTextColor}`}>
                      {animatedScore}
                    </span>
                    <span className="text-[10px] text-zinc-500 font-medium -mt-0.5">
                      /100
                    </span>
                  </div>
                </div>
                <span className="text-[11px] text-zinc-400 mt-1 font-medium">
                  {t("score_label")}
                </span>
              </div>
            </div>

            {/* Checklist items */}
            <div className="mt-6 pt-5 border-t border-white/5 space-y-3">
              {[
                {
                  id: "hours",
                  passed: Boolean(details.hasHours),
                  text: details.hasHours
                    ? t("check_hours_pass")
                    : t("check_hours_fail"),
                },
                {
                  id: "website",
                  passed: Boolean(details.hasWebsite || details.website),
                  text: details.hasWebsite || details.website
                    ? t("check_website_pass")
                    : t("check_website_fail"),
                },
                {
                  id: "phone",
                  passed: Boolean(details.phone),
                  text: details.phone
                    ? t("check_phone_pass")
                    : t("check_phone_fail"),
                },
                {
                  id: "photos",
                  passed: (details.photoCount ?? 0) >= 10,
                  text:
                    (details.photoCount ?? 0) >= 10
                      ? t("check_photos_pass")
                      : t("check_photos_fail"),
                },
                {
                  id: "reviews",
                  passed:
                    (details.rating ?? 0) >= 4.5 && (details.reviewCount ?? 0) >= 50,
                  text:
                    (details.rating ?? 0) >= 4.5 && (details.reviewCount ?? 0) >= 50
                      ? t("check_reviews_pass")
                      : (details.rating ?? 0) < 4.5
                        ? t("check_rating_fail")
                        : t("check_reviews_fail"),
                },
              ].map((item) => (
                <div key={item.id} className="flex items-center gap-3 text-start">
                  <div
                    className={`h-5 w-5 rounded-full flex items-center justify-center shrink-0 ${
                      item.passed
                        ? "bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20"
                        : "bg-red-500/10 text-red-400 ring-1 ring-red-500/20"
                    }`}
                  >
                    {item.passed ? (
                      <Check className="h-3 w-3" strokeWidth={3} />
                    ) : (
                      <X className="h-3 w-3" strokeWidth={3} />
                    )}
                  </div>
                  <span
                    className={`text-xs md:text-sm font-medium ${
                      item.passed ? "text-zinc-300" : "text-zinc-400"
                    }`}
                  >
                    {item.text}
                  </span>
                </div>
              ))}
            </div>

            {/* Actions footer */}
            <div className="mt-6 pt-5 border-t border-white/5 flex flex-wrap items-center justify-between gap-3">
              <Link
                href={`/signup?place=${encodeURIComponent(details.placeId)}`}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#FF6B00]/90 text-white font-medium text-sm transition-colors shadow-lg shadow-[#FF6B00]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00]"
              >
                <span>{t("fix_free")}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
              <button
                type="button"
                onClick={handleReset}
                className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors py-2 px-3 focus:outline-none"
              >
                {t("check_another")}
              </button>
            </div>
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
              <input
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
                className="w-full h-14 ps-12 pe-10 rounded-2xl bg-white/[0.04] ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-[#FF6B00] text-white placeholder:text-zinc-500 transition-all text-base shadow-sm"
              />

              {/* Loading spinner in input */}
              {isSearching && (
                <div className="absolute end-4 top-1/2 -translate-y-1/2 text-zinc-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              )}

              {/* Autocomplete Dropdown */}
              {isOpen && predictions.length > 0 && (
                <ul
                  id="venue-autocomplete-list"
                  role="listbox"
                  aria-label={t("venue_suggestions")}
                  className="absolute top-full start-0 end-0 mt-2 z-50 rounded-2xl border border-white/10 bg-zinc-900/95 backdrop-blur-xl shadow-2xl overflow-hidden py-1 max-h-80 overflow-y-auto"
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
                          ? "bg-white/[0.08]"
                          : "hover:bg-white/[0.04]"
                      }`}
                    >
                      <span className="font-semibold text-white text-sm line-clamp-1">
                        {p.name}
                      </span>
                      <span className="text-xs text-zinc-400 line-clamp-1 mt-0.5">
                        {p.address}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Muted line under input */}
            <div className="mt-2.5 ps-1 text-xs text-zinc-500 flex items-center gap-1.5">
              <span>{t("subtext")}</span>
            </div>

            {/* Gentle error message */}
            {error && (
              <div className="mt-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
