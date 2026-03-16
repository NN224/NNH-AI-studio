"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { Bell, ExternalLink } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { resolveMarkdownHref } from "@/lib/agent/markdown-links";

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  priority: "low" | "medium" | "high" | "urgent";
  category: string;
  actionUrl?: string | null;
  isRead: boolean;
  createdAt?: Date | string | null;
}

interface NotificationsCardProps {
  notifications: NotificationItem[];
  unreadCount: number;
  basePath?: string;
}

export function NotificationsCard({
  notifications,
  unreadCount,
  basePath,
}: NotificationsCardProps): React.ReactElement {
  const t = useTranslations("agent");

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <Card className="border-brand/30 bg-zinc-950/40 backdrop-blur-xl shadow-xl">
        <CardHeader className="border-b border-white/5 pb-3">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-brand/15 flex items-center justify-center">
              <Bell className="size-4 text-brand" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">
                {t("notifications_card_title")}
              </h4>
              <p className="text-xs text-muted-foreground">
                {t("notifications_unread_summary", { count: unreadCount })}
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-2 pt-4">
          {notifications.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("notifications_none")}
            </p>
          ) : (
            notifications.slice(0, 5).map((notification) => {
              const actionLink = resolveMarkdownHref(
                notification.actionUrl ?? undefined,
                basePath,
              );

              return (
                <div
                  key={notification.id}
                  className="rounded-lg border border-white/8 bg-white/5 p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-white">
                          {notification.title}
                        </span>
                        <Badge variant="outline" className="shrink-0">
                          {notification.isRead
                            ? t("notification_status_read")
                            : t("notification_status_unread")}
                        </Badge>
                      </div>
                      <p className="text-xs leading-relaxed text-zinc-300">
                        {notification.body}
                      </p>
                    </div>
                    <Badge variant="outline" className="shrink-0">
                      {t(
                        `priority_${notification.priority === "urgent" ? "high" : notification.priority}`,
                      )}
                    </Badge>
                  </div>

                  {actionLink !== null && actionLink.href !== "" && (
                    <div className="mt-3">
                      {actionLink.isInternal ? (
                        <Link
                          href={actionLink.href}
                          className="inline-flex items-center gap-1 text-xs text-primary hover:text-primary/80"
                        >
                          <ExternalLink className="size-3" />
                          {t("view_details")}
                        </Link>
                      ) : (
                        <a
                          href={actionLink.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-primary hover:text-primary/80"
                        >
                          <ExternalLink className="size-3" />
                          {t("view_details")}
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}

          {notifications.length > 5 && (
            <p className="pt-1 text-center text-xs text-muted-foreground">
              {t("notifications_more", { count: notifications.length - 5 })}
            </p>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
