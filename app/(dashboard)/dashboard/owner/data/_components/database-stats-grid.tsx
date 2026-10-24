import {
  Database,
  FileQuestion,
  Globe,
  MessageSquare,
  Shield,
  Users,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { DataIntegrityResult } from "@/app/actions/owner/owner-health";

interface DatabaseStatsGridProps {
  result: DataIntegrityResult | null;
}

export function DatabaseStatsGrid({
  result,
}: DatabaseStatsGridProps): React.ReactElement {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      <Card>
        <CardContent className="pt-6">
          <div className="text-center">
            <Users className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
            <div className="text-2xl font-bold tabular-nums">
              {result?.stats?.totalProfiles ?? 0}
            </div>
            <div className="text-xs text-muted-foreground">Users</div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="text-center">
            <Globe className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
            <div className="text-2xl font-bold tabular-nums">
              {result?.stats?.totalAccounts ?? 0}
            </div>
            <div className="text-xs text-muted-foreground">Google Accounts</div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="text-center">
            <Database className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
            <div className="text-2xl font-bold tabular-nums">
              {result?.stats?.totalLocations ?? 0}
            </div>
            <div className="text-xs text-muted-foreground">Locations</div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="text-center">
            <MessageSquare className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
            <div className="text-2xl font-bold tabular-nums">
              {result?.stats?.totalReviews ?? 0}
            </div>
            <div className="text-xs text-muted-foreground">Reviews</div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="text-center">
            <Shield className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
            <div className="text-2xl font-bold tabular-nums">
              {result?.stats?.totalBrandDna ?? 0}
            </div>
            <div className="text-xs text-muted-foreground">Brand DNA</div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="text-center">
            <FileQuestion className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
            <div className="text-2xl font-bold tabular-nums">
              {result?.stats?.totalKB ?? 0}
            </div>
            <div className="text-xs text-muted-foreground">KB Entries</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
