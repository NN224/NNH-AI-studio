import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, MapPin, Star, Activity, TrendingUp } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface QuickStatsCardProps {
  stats: {
    totalUsers: number;
    totalLocations: number;
    totalReviews: number;
    totalAccounts: number;
    reviewsToday: number;
  };
}

export function QuickStatsCard({
  stats,
}: QuickStatsCardProps): React.JSX.Element {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Quick Stats
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <StatItem
            icon={Users}
            label="Total Users"
            value={stats.totalUsers}
            color="text-blue-500"
          />
          <StatItem
            icon={MapPin}
            label="Total Locations"
            value={stats.totalLocations}
            color="text-purple-500"
          />
          <StatItem
            icon={Star}
            label="Total Reviews"
            value={stats.totalReviews}
            color="text-yellow-500"
          />
          <StatItem
            icon={TrendingUp}
            label="Reviews Today"
            value={stats.reviewsToday}
            color="text-green-500"
            badge="Today"
          />
        </div>
      </CardContent>
    </Card>
  );
}

function StatItem({
  icon: Icon,
  label,
  value,
  color,
  badge,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  color: string;
  badge?: string;
}): React.JSX.Element {
  return (
    <div className="flex items-center justify-between p-3 border rounded-lg">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg bg-muted ${color}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold">{value.toLocaleString()}</p>
        </div>
      </div>
      {badge !== null && badge !== undefined && badge !== "" && (
        <span className="text-xs bg-muted px-2 py-1 rounded">{badge}</span>
      )}
    </div>
  );
}
