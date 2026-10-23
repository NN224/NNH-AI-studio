"use client";

import React from "react";
import { User, Lock, Bell, CreditCard, Link2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { PlanId } from "@/lib/config/subscription-plans";

export type TabId =
  | "profile"
  | "security"
  | "notifications"
  | "billing"
  | "connected";

export interface NavProfileInfo {
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string | null;
}

interface SettingsNavProps {
  activeTab: TabId;
  onTabChange: (tabId: TabId) => void;
  profile: NavProfileInfo;
  subscriptionTier: PlanId;
}

interface NavItem {
  id: TabId;
  labelKey: string;
  icon: React.ElementType;
}

const navItems: NavItem[] = [
  { id: "profile", labelKey: "profile", icon: User },
  { id: "security", labelKey: "security", icon: Lock },
  { id: "notifications", labelKey: "notifications", icon: Bell },
  { id: "billing", labelKey: "billing", icon: CreditCard },
  { id: "connected", labelKey: "connected_accounts", icon: Link2 },
];

export function SettingsMobileNav({
  activeTab,
  onTabChange,
}: {
  activeTab: TabId;
  onTabChange: (tabId: TabId) => void;
}): React.JSX.Element {
  const t = useTranslations("settings");

  return (
    <div className="md:hidden border-b border-ui-12/5 bg-ui-2/50 sticky top-14 z-10">
      <div className="overflow-x-auto scrollbar-hide">
        <nav className="flex p-2 gap-1 min-w-max">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-ui-7 hover:bg-ui-12/5 hover:text-ui-12",
                )}
              >
                <Icon className="w-4 h-4" />
                {t(item.labelKey)}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export function SettingsDesktopSidebar({
  activeTab,
  onTabChange,
  profile,
  subscriptionTier,
}: SettingsNavProps): React.JSX.Element {
  const t = useTranslations("settings");
  const tPlan = useTranslations("plan");
  const tCommon = useTranslations("common");

  const fullName = `${profile.firstName} ${profile.lastName}`.trim();

  return (
    <aside className="hidden md:block md:w-72 lg:w-80 border-e border-ui-12/5 bg-ui-2/20 shrink-0 md:sticky md:top-14 md:h-[calc(100vh-3.5rem)] md:overflow-y-auto">
      <div className="p-5">
        {/* User Card */}
        <div className="flex items-center gap-3 mb-6 p-3 rounded-xl bg-gradient-to-br from-ui-2 to-ui-2/50 border border-ui-12/5">
          <div className="relative">
            <div className="w-11 h-11 rounded-full bg-ui-3 flex items-center justify-center text-ui-12 font-medium border border-ui-12/10 overflow-hidden">
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={tCommon("avatar_alt")}
                  className="w-full h-full object-cover"
                />
              ) : profile.firstName ? (
                <span className="text-sm">
                  {profile.firstName.charAt(0)}
                  {profile.lastName.charAt(0)}
                </span>
              ) : (
                <User className="w-5 h-5 text-ui-7" />
              )}
            </div>
            <div className="absolute -bottom-0.5 -end-0.5 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-ui-2" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-ui-12 font-medium text-sm truncate">
              {fullName || t("user_fallback")}
            </h3>
            <p className="text-caption text-ui-6 truncate">
              {profile.email}
            </p>
            <div className="mt-1.5 inline-flex items-center px-1.5 py-0.5 rounded text-3xs font-medium bg-green-500/10 text-green-400 border border-green-500/20">
              {tPlan(subscriptionTier)}
            </div>
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={cn(
                  "w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all group text-start",
                  isActive
                    ? "bg-primary/10 text-primary border-s-[3px] border-primary"
                    : "text-ui-7 hover:bg-ui-12/5 hover:text-ui-12 border-s-[3px] border-transparent",
                )}
              >
                <Icon
                  className={cn(
                    "w-4 h-4 me-3 transition-opacity",
                    isActive
                      ? "opacity-100"
                      : "opacity-70 group-hover:opacity-100",
                  )}
                />
                {t(item.labelKey)}
              </button>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
