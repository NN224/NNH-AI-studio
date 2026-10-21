"use client";

import type React from "react";
import { useLocale, useTranslations } from "next-intl";
import { getDemoMetricSummary } from "./performance-panel";
import {
  Eye,
  Phone,
  Navigation,
  Globe,
  TrendingUp,
  TrendingDown,
  MessageSquare,
  Clock,
  Megaphone,
  ArrowRight,
  Star,
  Sparkles,
} from "lucide-react";

export interface OverviewPanelProps {
  onNavigate?: (tab: "reviews" | "posts" | "profile" | "performance") => void;
}

export function OverviewPanel({
  onNavigate,
}: OverviewPanelProps): React.JSX.Element {
  const t = useTranslations("landing_demo");
  const locale = useLocale();

  const summary = getDemoMetricSummary(30);

  const stats = [
    {
      key: "views",
      label: t("overview.stats.views_label"),
      period: t("overview.stats.views_period"),
      value: summary.views.total.toLocaleString(locale),
      change: summary.views.change,
      isPositive: true,
      icon: Eye,
    },
    {
      key: "calls",
      label: t("overview.stats.calls_label"),
      period: t("overview.stats.calls_period"),
      value: summary.calls.total.toLocaleString(locale),
      change: summary.calls.change,
      isPositive: true,
      icon: Phone,
    },
    {
      key: "directions",
      label: t("overview.stats.directions_label"),
      period: t("overview.stats.directions_period"),
      value: summary.directions.total.toLocaleString(locale),
      change: summary.directions.change,
      isPositive: true,
      icon: Navigation,
    },
    {
      key: "website",
      label: t("overview.stats.website_label"),
      period: t("overview.stats.website_period"),
      value: summary.website.total.toLocaleString(locale),
      change: summary.website.change,
      isPositive: true,
      icon: Globe,
    },
  ];

  const attentionItems = [
    {
      id: "reviews",
      title: t("overview.attention.item_reviews_title"),
      desc: t("overview.attention.item_reviews_desc"),
      actionLabel: t("overview.attention.item_reviews_action"),
      targetTab: "reviews" as const,
      icon: MessageSquare,
      iconColor: "text-primary",
      iconBg: "bg-primary/10 border-primary/20",
    },
    {
      id: "hours",
      title: t("overview.attention.item_hours_title"),
      desc: t("overview.attention.item_hours_desc"),
      actionLabel: t("overview.attention.item_hours_action"),
      targetTab: "profile" as const,
      icon: Clock,
      iconColor: "text-amber-400",
      iconBg: "bg-amber-400/10 border-amber-400/20",
    },
    {
      id: "posts",
      title: t("overview.attention.item_posts_title"),
      desc: t("overview.attention.item_posts_desc"),
      actionLabel: t("overview.attention.item_posts_action"),
      targetTab: "posts" as const,
      icon: Megaphone,
      iconColor: "text-blue-400",
      iconBg: "bg-blue-400/10 border-blue-400/20",
    },
  ];

  return (
    <div className="h-full w-full overflow-y-auto p-4 sm:p-5 space-y-4 text-start">
      {/* 4 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((stat) => (
          <div
            key={stat.key}
            className="p-3.5 rounded-xl bg-zinc-900/60 border border-border flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs text-zinc-400 font-medium truncate">
                {stat.label}
              </span>
              <stat.icon className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
                {stat.value}
              </div>
              <div className="flex items-center gap-1.5 mt-1 text-[11px]">
                <span
                  className={`inline-flex items-center gap-0.5 font-medium ${
                    stat.isPositive ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {stat.isPositive ? (
                    <TrendingUp className="w-3 h-3" />
                  ) : (
                    <TrendingDown className="w-3 h-3" />
                  )}
                  <span>{stat.change}</span>
                </span>
                <span className="text-zinc-500 truncate">{stat.period}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Grid: Needs attention + Latest review preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Needs your attention (col-span-7) */}
        <div className="lg:col-span-7 space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-white uppercase tracking-wider">
              {t("overview.attention.title")}
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
              {t("overview.attention.count_badge")}
            </span>
          </div>

          <div className="space-y-2">
            {attentionItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate?.(item.targetTab)}
                className="w-full text-start p-3 rounded-xl bg-zinc-900/40 hover:bg-zinc-900/80 border border-border hover:border-zinc-700 transition-colors flex items-center justify-between gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${item.iconBg} ${item.iconColor}`}
                  >
                    <item.icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-white truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-zinc-400 truncate">
                      {item.desc}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[11px] text-zinc-400 group-hover:text-primary transition-colors hidden sm:inline">
                    {item.actionLabel}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-primary transition-colors rtl:rotate-180" />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Latest Review Preview Card (col-span-5) */}
        <div className="lg:col-span-5 p-4 rounded-xl bg-zinc-900/40 border border-border flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-border">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-white">
                  {t("overview.latest_review.title")}
                </span>
                <span className="text-[10px] text-zinc-500">
                  · {t("overview.latest_review.time_ago")}
                </span>
              </div>
              <div className="flex items-center gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className="w-3 h-3 fill-amber-400 text-amber-400"
                  />
                ))}
              </div>
            </div>

            <div className="mt-2.5">
              <div className="flex items-center gap-2 mb-1.5">
                <div className="w-5 h-5 rounded-full bg-zinc-800 border border-border flex items-center justify-center text-[10px] font-semibold text-zinc-300">
                  RK
                </div>
                <span className="text-xs font-medium text-zinc-200">
                  {t("overview.latest_review.author")}
                </span>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed line-clamp-2">
                "{t("overview.latest_review.text")}"
              </p>
            </div>

            {/* AI Draft preview snippet */}
            <div className="mt-2.5 p-2.5 rounded-lg bg-zinc-950/70 border border-border space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] text-primary font-medium">
                <Sparkles className="w-3 h-3" />
                <span>{t("overview.latest_review.ai_draft_badge")}</span>
              </div>
              <p className="text-[11px] text-zinc-400 line-clamp-2 italic">
                {t("overview.latest_review.ai_draft_preview")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate?.("reviews")}
            className="w-full mt-2 h-8 px-3 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs font-medium transition-colors flex items-center justify-center gap-1.5 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span>{t("overview.latest_review.action_approve")}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        </div>
      </div>
    </div>
  );
}
