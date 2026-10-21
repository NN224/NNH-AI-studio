"use client";

import type React from "react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslations } from "next-intl";
import {
  LayoutDashboard,
  MessageSquare,
  Megaphone,
  Store,
  BarChart3,
  Star,
  Lock,
  Sparkles,
} from "lucide-react";

import { OverviewPanel } from "./overview-panel";
import { ReviewsPanel } from "./reviews-panel";
import { PostsPanel } from "./posts-panel";
import { ProfilePanel } from "./profile-panel";
import { PerformancePanel } from "./performance-panel";

export type DemoTab =
  | "overview"
  | "reviews"
  | "posts"
  | "profile"
  | "performance";

export function DemoDashboard(): React.JSX.Element {
  const t = useTranslations("landing_demo");
  const [activeTab, setActiveTab] = useState<DemoTab>("overview");

  const tabs = [
    {
      id: "overview" as const,
      label: t("tabs.overview"),
      icon: LayoutDashboard,
    },
    {
      id: "reviews" as const,
      label: t("tabs.reviews"),
      icon: MessageSquare,
    },
    {
      id: "posts" as const,
      label: t("tabs.posts"),
      icon: Megaphone,
    },
    {
      id: "profile" as const,
      label: t("tabs.profile"),
      icon: Store,
    },
    {
      id: "performance" as const,
      label: t("tabs.performance"),
      icon: BarChart3,
    },
  ];

  return (
    <div className="w-full">
      {/* Browser-like Outer Frame */}
      <div className="rounded-2xl bg-zinc-950/90 border border-border shadow-2xl overflow-hidden text-start">
        {/* Browser Top Chrome (Window controls & fake address bar) */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-zinc-900/80 border-b border-border">
          <div className="flex items-center gap-1.5 w-16">
            <div className="w-2.5 h-2.5 rounded-full bg-zinc-700/60" />
            <div className="w-2.5 h-2.5 rounded-full bg-zinc-700/60" />
            <div className="w-2.5 h-2.5 rounded-full bg-zinc-700/60" />
          </div>

          <div className="flex items-center justify-center gap-1.5 px-3 py-1 rounded-md bg-zinc-950/80 border border-border/80 text-[11px] text-zinc-400 font-mono max-w-[220px] sm:max-w-xs w-full truncate select-none">
            <Lock className="w-3 h-3 text-emerald-400 shrink-0" />
            <span className="truncate">nnh.ae/dashboard</span>
          </div>

          <div className="w-16" />
        </div>

        {/* Venue Top Bar: Venue context, 4.7 Rating, Example Badge, Synced Pill */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-border bg-zinc-950/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-zinc-900 border border-border flex items-center justify-center text-xs font-bold text-white tracking-wider shadow-sm">
              ZL
            </div>
            <div className="text-start">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold text-white">
                  {t("venue_name")}
                </span>
                <span className="text-xs text-zinc-500 hidden sm:inline">
                  · {t("venue_area")}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                <div className="flex items-center text-amber-400">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span className="ms-1 font-semibold text-white">4.7</span>
                </div>
                <span className="text-zinc-600">·</span>
                <span className="text-zinc-400 text-[11px]">Google Business</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide uppercase bg-zinc-900 text-zinc-400 border border-border">
              {t("example_badge")}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-950/40 text-emerald-400 border border-emerald-800/40">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>{t("synced")}</span>
            </span>
          </div>
        </div>

        {/* Tab Bar: role="tablist", aria-selected, horizontally scrollable on mobile */}
        <div className="px-3 sm:px-6 border-b border-border bg-zinc-950/50 overflow-x-auto no-scrollbar">
          <div
            role="tablist"
            aria-label={t("dashboard_tabs_aria")}
            className="flex items-center gap-1 py-2 min-w-max"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  id={`demo-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`demo-panel-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? "bg-primary/10 text-primary border border-primary/25 shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60 border border-transparent"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${
                      isActive ? "text-primary" : "text-zinc-400"
                    }`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Area: Fixed height (h-[520px] on md+, auto on mobile) with AnimatePresence */}
        <div className="relative w-full h-[520px] max-md:h-auto overflow-hidden bg-zinc-950/40">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              role="tabpanel"
              id={`demo-panel-${activeTab}`}
              aria-labelledby={`demo-tab-${activeTab}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="h-full w-full"
            >
              {activeTab === "overview" && (
                <OverviewPanel onNavigate={(tab) => setActiveTab(tab)} />
              )}
              {activeTab === "reviews" && <ReviewsPanel />}
              {activeTab === "posts" && <PostsPanel />}
              {activeTab === "profile" && <ProfilePanel />}
              {activeTab === "performance" && <PerformancePanel />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Subtle Hint Line Under Frame */}
      <div className="mt-3.5 flex items-center justify-center gap-1.5 text-xs text-zinc-400 select-none">
        <Sparkles className="w-3.5 h-3.5 text-primary" />
        <span>{t("hint")}</span>
      </div>
    </div>
  );
}
