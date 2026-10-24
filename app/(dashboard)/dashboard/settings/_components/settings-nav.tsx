"use client";

import React from "react";
import { User, Lock, Bell, CreditCard, Link2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { PlanId } from "@/lib/config/subscription-plans";
import { SETTINGS_ASIDE_CLASS } from "./settings-skeleton";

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
    <div className="md:hidden border-b border-border bg-ui-2 sticky top-14 z-10">
      <div className="overflow-x-auto scrollbar-hide">
        <nav className="flex p-2 gap-1 min-w-max">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <Button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                variant="outline"
                aria-pressed={isActive}
                className="whitespace-nowrap"
              >
                <Icon className="w-4 h-4" />
                {t(item.labelKey)}
              </Button>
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
    <aside className={SETTINGS_ASIDE_CLASS}>
      <div className="p-5">
        <Card size="compact" className="flex-row items-center gap-3 mb-6 p-3">
          <div className="w-11 h-11 rounded-full bg-ui-3 flex items-center justify-center text-ui-12 font-medium overflow-hidden shrink-0">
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
          <div className="flex-1 min-w-0">
            <h3 className="text-ui-12 font-medium text-sm truncate">
              {fullName || t("user_fallback")}
            </h3>
            <p className="text-caption text-ui-6 truncate">{profile.email}</p>
            <Badge variant="outline" className="mt-1.5">
              {tPlan(subscriptionTier)}
            </Badge>
          </div>
        </Card>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <Button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                variant="ghost"
                size="auto"
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "w-full justify-start whitespace-normal text-start font-normal px-3 py-2",
                  isActive && "bg-ui-3 font-medium text-foreground",
                )}
              >
                <Icon
                  className={cn(
                    "w-4 h-4 me-3",
                    isActive ? "text-foreground" : "text-muted-foreground",
                  )}
                />
                {t(item.labelKey)}
              </Button>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
