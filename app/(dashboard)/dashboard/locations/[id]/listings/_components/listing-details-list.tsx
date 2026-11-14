"use client";

import { Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { copyTextToClipboard } from "@/lib/client/clipboard";
import type { ListingDetail, ListingDetailField } from "@/lib/listings/details";

// Values that read left to right in any locale.
const LTR_FIELDS: ReadonlySet<ListingDetailField> = new Set([
  "phone",
  "website",
]);

interface ListingDetailsListProps {
  details: ListingDetail[];
}

export function ListingDetailsList({
  details,
}: ListingDetailsListProps): React.JSX.Element {
  const t = useTranslations("listings");

  const copy = async (value: string): Promise<void> => {
    if (await copyTextToClipboard(value)) toast.success(t("copied"));
  };

  return (
    <dl className="divide-y divide-border/40 rounded-md border border-border/60">
      {details.map(({ field, value }) => {
        const label = t(`field.${field}`);
        return (
          <div key={field} className="flex items-start gap-3 px-3 py-2">
            <div className="min-w-0 flex-1 text-start">
              <dt className="text-xs font-semibold text-muted-foreground">
                {label}
              </dt>
              <dd className="break-words text-sm text-foreground">
                {LTR_FIELDS.has(field) ? <bdi dir="ltr">{value}</bdi> : value}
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
  );
}
