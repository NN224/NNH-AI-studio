"use client";

import { Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { copyTextToClipboard } from "@/lib/client/clipboard";
import type { ListingDetail } from "@/lib/listings/details";

interface ListingDetailsCardProps {
  details: ListingDetail[];
}

/** The venue's details, shown once beside the platform list, each one copyable. */
export function ListingDetailsCard({
  details,
}: ListingDetailsCardProps): React.JSX.Element {
  const t = useTranslations("listings");

  const copy = async (value: string): Promise<void> => {
    if (await copyTextToClipboard(value)) toast.success(t("copied"));
  };
  const everything = details
    .map(({ field, value }) => `${t(`field.${field}`)}: ${value}`)
    .join("\n");

  return (
    <Card className="gap-4 lg:sticky lg:top-6">
      <CardHeader>
        <CardDescription>{t("details_hint")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="divide-y divide-border/50">
          {details.map(({ field, value }) => {
            const label = t(`field.${field}`);
            return (
              <div
                key={field}
                className="flex items-start gap-2 py-2.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <dt className="text-xs font-semibold text-muted-foreground">
                    {label}
                  </dt>
                  {/* dir="auto": an English value reads left to right inside the Arabic page. */}
                  <dd
                    dir="auto"
                    className={
                      field === "description"
                        ? "line-clamp-4 break-words text-sm text-foreground"
                        : "break-words text-sm text-foreground"
                    }
                  >
                    {value}
                  </dd>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("copy", { field: label })}
                  onClick={() => void copy(value)}
                >
                  <Copy aria-hidden="true" />
                </Button>
              </div>
            );
          })}
        </dl>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => void copy(everything)}
        >
          <Copy aria-hidden="true" />
          {t("copy_all")}
        </Button>
      </CardContent>
    </Card>
  );
}
