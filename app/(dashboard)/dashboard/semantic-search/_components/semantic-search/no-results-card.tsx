import type React from "react";
import { AlertCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useTranslations } from "next-intl";

export function NoResultsCard(): React.JSX.Element {
  const t = useTranslations("semanticSearch");

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="text-center py-8">
          <AlertCircle className="w-12 h-12 text-ui-7 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-ui-2 mb-2">
            {t("no_results")}
          </h3>
          <p className="text-muted-foreground">{t("try_adjusting")}</p>
        </div>
      </CardContent>
    </Card>
  );
}
