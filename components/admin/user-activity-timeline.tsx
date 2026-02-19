import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, UserCheck, Trash2, Ban, Download } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { getUserActivityLogs } from "@/app/actions/admin/activity";

interface UserActivityTimelineProps {
  userId: string;
}

const ACTION_CONFIG = {
  user_viewed: {
    icon: Activity,
    color: "text-blue-500",
    label: "User Viewed",
  },
  user_suspended: {
    icon: Ban,
    color: "text-yellow-500",
    label: "User Suspended",
  },
  user_reactivated: {
    icon: UserCheck,
    color: "text-green-500",
    label: "User Reactivated",
  },
  user_deleted: {
    icon: Trash2,
    color: "text-red-500",
    label: "User Deleted",
  },
  user_exported: {
    icon: Download,
    color: "text-purple-500",
    label: "User Exported",
  },
  bulk_suspend: {
    icon: Ban,
    color: "text-orange-500",
    label: "Bulk Suspend",
  },
  bulk_delete: {
    icon: Trash2,
    color: "text-red-600",
    label: "Bulk Delete",
  },
} as const;

export async function UserActivityTimeline({
  userId,
}: UserActivityTimelineProps): Promise<React.JSX.Element> {
  const result = await getUserActivityLogs({ userId, limit: 20 });

  if (
    result.success !== true ||
    result.data === null ||
    result.data === undefined
  ) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            <CardTitle>Recent Activity</CardTitle>
          </div>
          <CardDescription>Latest admin actions on this user</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground py-8">
            Unable to load activity logs
          </p>
        </CardContent>
      </Card>
    );
  }

  const { logs } = result.data;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          <CardTitle>Recent Activity</CardTitle>
        </div>
        <CardDescription>
          Admin actions performed on this user account
        </CardDescription>
      </CardHeader>
      <CardContent>
        {logs.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">
            No activity logs yet
          </p>
        ) : (
          <div className="space-y-4">
            {logs.map((log, index) => {
              const config =
                ACTION_CONFIG[log.action as keyof typeof ACTION_CONFIG] ??
                ACTION_CONFIG.user_viewed;
              const Icon = config.icon;
              const color = config.color;

              return (
                <div key={log.id} className="flex gap-4">
                  <div className="relative">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-full border-2 bg-background ${color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    {index < logs.length - 1 && (
                      <div className="absolute left-5 top-10 h-8 w-0.5 bg-border" />
                    )}
                  </div>
                  <div className="flex-1 space-y-1 pt-1">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">{config.label}</p>
                      <Badge variant="outline" className="text-xs">
                        {formatDistanceToNow(new Date(log.createdAt), {
                          addSuffix: true,
                        })}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      By: {log.adminEmail}
                    </p>
                    {log.details !== null &&
                    log.details !== undefined &&
                    typeof log.details === "object" &&
                    "reason" in log.details ? (
                      <p className="text-xs text-muted-foreground mt-1">
                        Reason:{" "}
                        {String(
                          (log.details as Record<string, unknown>).reason,
                        )}
                      </p>
                    ) : null}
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
