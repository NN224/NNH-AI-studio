import type React from "react";
import { Database } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useTranslations } from "next-intl";

interface SearchHeaderProps {
  fromCache: boolean;
}

export function SearchHeader({
  fromCache,
}: SearchHeaderProps): React.JSX.Element {
  const t = useTranslations("semanticSearch");

  return (
    <div className="flex justify-between items-center">
      <div>
        <h2 className="text-2xl font-bold">{t("title")}</h2>
        <p className="text-muted-foreground">{t("description")}</p>
      </div>
      {fromCache && (
        <Badge variant="secondary" className="flex items-center gap-1">
          <Database className="w-3 h-3" />
          {t("from_cache")}
        </Badge>
      )}
    </div>
  );
}
