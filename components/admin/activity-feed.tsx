import { getLocale } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getRecentAdminActivity } from "@/app/actions/admin/activity";
import { formatLocaleDate } from "@/lib/utils";
import {
  Activity,
  AlertCircle,
  Ban,
  CheckCircle2,
  CreditCard,
  Download,
  Settings2,
  Trash2,
  UserCheck,
} from "lucide-react";

const ACTION_CONFIG = {
  user_viewed: {
    icon: Activity,
    color: "text-blue-500",
    label: { en: "User viewed", ar: "تم عرض المستخدم" },
  },
  user_suspended: {
    icon: Ban,
    color: "text-yellow-500",
    label: { en: "User suspended", ar: "تم إيقاف المستخدم" },
  },
  user_reactivated: {
    icon: UserCheck,
    color: "text-green-500",
    label: { en: "User reactivated", ar: "تمت إعادة تفعيل المستخدم" },
  },
  user_deleted: {
    icon: Trash2,
    color: "text-red-500",
    label: { en: "User deleted", ar: "تم حذف المستخدم" },
  },
  user_exported: {
    icon: Download,
    color: "text-purple-500",
    label: { en: "User exported", ar: "تم تصدير المستخدم" },
  },
  bulk_suspend: {
    icon: Ban,
    color: "text-orange-500",
    label: { en: "Bulk suspend", ar: "إيقاف جماعي" },
  },
  bulk_delete: {
    icon: Trash2,
    color: "text-red-600",
    label: { en: "Bulk delete", ar: "حذف جماعي" },
  },
  bulk_export: {
    icon: Download,
    color: "text-purple-500",
    label: { en: "Bulk export", ar: "تصدير جماعي" },
  },
  config_changed: {
    icon: Settings2,
    color: "text-sky-500",
    label: { en: "Config changed", ar: "تم تغيير الإعداد" },
  },
  alert_resolved: {
    icon: CheckCircle2,
    color: "text-emerald-500",
    label: { en: "Alert resolved", ar: "تم حل التنبيه" },
  },
  health_check: {
    icon: Activity,
    color: "text-cyan-500",
    label: { en: "Health check", ar: "فحص الصحة" },
  },
  update_subscription: {
    icon: CreditCard,
    color: "text-indigo-500",
    label: { en: "Subscription updated", ar: "تم تحديث الاشتراك" },
  },
  cancel_subscription: {
    icon: AlertCircle,
    color: "text-rose-500",
    label: { en: "Subscription canceled", ar: "تم إلغاء الاشتراك" },
  },
} as const;

export async function ActivityFeed(): Promise<React.JSX.Element> {
  const locale = await getLocale();
  const isArabic = locale === "ar";
  const result = await getRecentAdminActivity({ limit: 10 });

  const copy = {
    title: isArabic ? "النشاط الأخير" : "Recent Activity",
    description: isArabic
      ? "آخر إجراءات الإدارة على مستوى النظام"
      : "Latest admin actions across the system",
    empty: isArabic ? "لا يوجد نشاط إداري بعد" : "No admin activity yet",
    error: isArabic ? "تعذر تحميل سجل النشاط" : "Unable to load activity feed",
    by: isArabic ? "بواسطة" : "By",
    resource: isArabic ? "المورد" : "Resource",
    reason: isArabic ? "السبب" : "Reason",
  };

  if (
    result.success !== true ||
    result.data === null ||
    result.data === undefined
  ) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            {copy.title}
          </CardTitle>
          <CardDescription>{copy.description}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="py-8 text-center text-muted-foreground">{copy.error}</p>
        </CardContent>
      </Card>
    );
  }

  const { logs } = result.data;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          {copy.title}
        </CardTitle>
        <CardDescription>{copy.description}</CardDescription>
      </CardHeader>
      <CardContent>
        {logs.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">{copy.empty}</p>
        ) : (
          <div className="space-y-4">
            {logs.map((log) => {
              const config = ACTION_CONFIG[
                log.action as keyof typeof ACTION_CONFIG
              ] ?? {
                icon: Activity,
                color: "text-zinc-400",
                label: { en: log.action, ar: log.action },
              };
              const Icon = config.icon;
              const resourceLabel =
                log.resourceType !== null &&
                log.resourceType !== undefined &&
                log.resourceType !== ""
                  ? `${copy.resource}: ${log.resourceType}`
                  : null;
              const reason =
                log.details !== null &&
                log.details !== undefined &&
                typeof log.details === "object" &&
                "reason" in log.details
                  ? String((log.details as Record<string, unknown>).reason)
                  : null;

              return (
                <div
                  key={log.id}
                  className="flex items-start gap-4 rounded-xl border border-border/60 p-3"
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border bg-background ${config.color}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium">
                        {config.label[isArabic ? "ar" : "en"]}
                      </p>
                      <Badge variant="outline" className="text-[11px]">
                        {formatLocaleDate(log.createdAt, locale, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {copy.by}: {log.adminEmail}
                    </p>
                    {resourceLabel !== null && (
                      <p className="text-xs text-muted-foreground">
                        {resourceLabel}
                      </p>
                    )}
                    {reason !== null && (
                      <p className="text-xs text-muted-foreground">
                        {copy.reason}: {reason}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
