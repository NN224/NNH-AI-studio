"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowRight,
  ChevronRight,
  Image as ImageIcon,
  MessageSquare,
  RefreshCw,
  Send,
  Star,
  TrendingDown,
  UserCheck,
} from "lucide-react";
import { VISIBLE_PRIORITIES, type Priority } from "@/lib/audit/priorities";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface MorePrioritiesProps {
  priorities: Priority[];
  locationId: string;
  auditIssueCount: number;
}

function getActionIcon(action: Priority["action"]): React.ElementType {
  switch (action) {
    case "reply_negative":
      return MessageSquare;
    case "review_link":
      return Star;
    case "performance":
      return TrendingDown;
    case "reconnect":
      return RefreshCw;
    case "post":
      return Send;
    case "photos":
      return ImageIcon;
    case "reviews":
      return MessageSquare;
    case "profile":
      return UserCheck;
    default:
      return AlertCircle;
  }
}

function getShortHeadline(
  priority: Priority,
  t: (key: string, values?: Record<string, string | number>) => string,
): string {
  const { action, signal } = priority;
  switch (action) {
    case "reply_negative":
      return t("reply_negative_short", { count: signal.value ?? 1 });
    case "review_link":
      return t("review_link_short");
    case "performance":
      return t("performance_short");
    case "reconnect":
      return t("reconnect_short");
    case "post":
      return t("post_short");
    case "photos":
      return t("photos_short");
    case "reviews":
      return t("reviews_short", { count: signal.value ?? 1 });
    case "profile":
      return t("profile_short");
    default:
      return t("profile_short");
  }
}

export function MorePriorities({
  priorities,
  locationId,
  auditIssueCount,
}: MorePrioritiesProps): React.JSX.Element {
  const t = useTranslations("overview_priority");
  const moreItems = priorities.slice(1, VISIBLE_PRIORITIES);
  const auditHref = `/dashboard/locations/${locationId}/profile`;

  return (
    <div className="flex flex-col gap-3">
      {moreItems.length > 0 && (
        <div className="flex flex-col gap-2">
          {moreItems.map((p) => {
            const Icon = getActionIcon(p.action);
            const headline = getShortHeadline(p, t);
            const isCritical = p.severity === "critical";

            return (
              <Button
                key={p.signalId}
                asChild
                variant="ghost"
                size="auto"
                className="w-full justify-between whitespace-normal rounded-lg text-start font-normal group flex items-center gap-3 p-3.5"
              >
                <Link href={p.href}>
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={cn(
                        "p-2 rounded-lg shrink-0",
                        isCritical
                          ? "bg-danger-bg/10 text-danger"
                          : "bg-warning-bg/10 text-warning",
                      )}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-medium text-ui-9 truncate">
                      {headline}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-ui-7 group-hover:text-ui-9 shrink-0">
                    <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
                  </div>
                </Link>
              </Button>
            );
          })}
        </div>
      )}

      {/* Footer link to the audit beside the Profile tab */}
      <div className="pt-1">
        <Button
          asChild
          variant="ghost"
          size="auto"
          className="text-muted-foreground hover:text-foreground group gap-1.5"
        >
          <Link href={auditHref}>
            <span>{t("see_all_checks", { count: auditIssueCount })}</span>
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
