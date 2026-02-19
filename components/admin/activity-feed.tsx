import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity } from "lucide-react";

export async function ActivityFeed(): Promise<React.JSX.Element> {
  // TODO: Implement actual activity feed from admin_activity_logs
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Recent Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground text-center py-8">
          Activity feed coming soon
        </p>
      </CardContent>
    </Card>
  );
}
