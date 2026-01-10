import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Activity,
  MapPin,
  MessageSquare,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface ActivityItem {
  id: string;
  type: "sync" | "review" | "ai_response" | "location_added";
  title: string;
  description: string;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

interface UserActivityTimelineProps {
  userId: string;
}

export async function UserActivityTimeline({
  userId,
}: UserActivityTimelineProps) {
  // TODO: Fetch real activity data from database
  // For now, show placeholder
  const activities: ActivityItem[] = [
    {
      id: "1",
      type: "sync",
      title: "Location sync completed",
      description: "Synced 3 locations from Google Business",
      timestamp: new Date(Date.now() - 1000 * 60 * 30), // 30 min ago
    },
    {
      id: "2",
      type: "review",
      title: "New review received",
      description: "5-star review on Downtown Location",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
    },
    {
      id: "3",
      type: "ai_response",
      title: "AI response generated",
      description: "Replied to customer review using AI",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5), // 5 hours ago
    },
    {
      id: "4",
      type: "location_added",
      title: "New location connected",
      description: "Added Main Street Branch",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24), // 1 day ago
    },
  ];

  const getIcon = (type: ActivityItem["type"]) => {
    const icons = {
      sync: RefreshCw,
      review: MessageSquare,
      ai_response: Sparkles,
      location_added: MapPin,
    };
    return icons[type];
  };

  const getColor = (type: ActivityItem["type"]) => {
    const colors = {
      sync: "text-blue-500",
      review: "text-green-500",
      ai_response: "text-purple-500",
      location_added: "text-orange-500",
    };
    return colors[type];
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          <CardTitle>Recent Activity</CardTitle>
        </div>
        <CardDescription>Latest user actions and events</CardDescription>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">
            No recent activity
          </p>
        ) : (
          <div className="space-y-4">
            {activities.map((activity, index) => {
              const Icon = getIcon(activity.type);
              const color = getColor(activity.type);

              return (
                <div key={activity.id} className="flex gap-4">
                  <div className="relative">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-full border-2 bg-background ${color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    {index < activities.length - 1 && (
                      <div className="absolute left-5 top-10 h-8 w-0.5 bg-border" />
                    )}
                  </div>
                  <div className="flex-1 space-y-1 pt-1">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">{activity.title}</p>
                      <Badge variant="outline" className="text-xs">
                        {formatDistanceToNow(activity.timestamp, {
                          addSuffix: true,
                        })}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {activity.description}
                    </p>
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
