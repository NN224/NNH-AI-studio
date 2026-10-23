import { AlertCircle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useTranslations } from "next-intl";

interface DataIssuesSummaryProps {
  totalIssues: number;
}

export function DataIssuesSummary({
  totalIssues,
}: DataIssuesSummaryProps): React.ReactElement {
  const t = useTranslations("owner");

  return (
    <Card className="border-yellow-500/50">
      <CardHeader>
        <div className="flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-yellow-500" />
          <CardTitle className="text-yellow-500">
            {t("data_issues_detected")}
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {t("data_integrity_issues", { count: totalIssues })}
          </p>
          <Link href="/dashboard/owner/data">
            <Button variant="outline" size="sm">
              {t("view_issues")}
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
