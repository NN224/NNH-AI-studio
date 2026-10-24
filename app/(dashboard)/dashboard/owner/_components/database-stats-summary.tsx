import {
  Code2,
  Database,
  Globe,
  Shield,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useTranslations } from "next-intl";
import type { DashboardStats } from "./use-owner-stats";

interface DatabaseStatsSummaryProps {
  stats: DashboardStats;
}

export function DatabaseStatsSummary({
  stats,
}: DatabaseStatsSummaryProps): React.ReactElement {
  const t = useTranslations("owner");

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("database_statistics")}</CardTitle>
        <CardDescription>{t("current_data_counts")}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="text-center p-3 rounded-lg bg-muted/50">
            <Users className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
            <div className="text-xl font-bold tabular-nums">
              {stats.dataIntegrity?.stats.totalProfiles ?? 0}
            </div>
            <div className="text-xs text-muted-foreground">{t("users")}</div>
          </div>
          <div className="text-center p-3 rounded-lg bg-muted/50">
            <Globe className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
            <div className="text-xl font-bold tabular-nums">
              {stats.dataIntegrity?.stats.totalAccounts ?? 0}
            </div>
            <div className="text-xs text-muted-foreground">
              {t("google_accounts")}
            </div>
          </div>
          <div className="text-center p-3 rounded-lg bg-muted/50">
            <Database className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
            <div className="text-xl font-bold tabular-nums">
              {stats.dataIntegrity?.stats.totalLocations ?? 0}
            </div>
            <div className="text-xs text-muted-foreground">
              {t("locations")}
            </div>
          </div>
          <div className="text-center p-3 rounded-lg bg-muted/50">
            <TrendingUp className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
            <div className="text-xl font-bold tabular-nums">
              {stats.dataIntegrity?.stats.totalReviews ?? 0}
            </div>
            <div className="text-xs text-muted-foreground">{t("reviews")}</div>
          </div>
          <div className="text-center p-3 rounded-lg bg-muted/50">
            <Shield className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
            <div className="text-xl font-bold tabular-nums">
              {stats.dataIntegrity?.stats.totalBrandDna ?? 0}
            </div>
            <div className="text-xs text-muted-foreground">
              {t("brand_dna")}
            </div>
          </div>
          <div className="text-center p-3 rounded-lg bg-muted/50">
            <Code2 className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
            <div className="text-xl font-bold tabular-nums">
              {stats.dataIntegrity?.stats.totalKB ?? 0}
            </div>
            <div className="text-xs text-muted-foreground">
              {t("kb_entries")}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
