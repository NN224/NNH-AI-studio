"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";

interface OwnerDashboardHeaderProps {
  isPending: boolean;
  onRefresh: () => void;
}

export function OwnerDashboardHeader({
  isPending,
  onRefresh,
}: OwnerDashboardHeaderProps): React.ReactElement {
  const t = useTranslations("owner");

  return (
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          {t("admin_dashboard")}
        </h1>
        <p className="text-muted-foreground">{t("system_overview_desc")}</p>
      </div>
      <Button onClick={onRefresh} variant="outline" disabled={isPending}>
        <RefreshCw
          className={`h-4 w-4 me-2 ${isPending ? "animate-spin" : ""}`}
        />
        {t("refresh_all")}
      </Button>
    </div>
  );
}
