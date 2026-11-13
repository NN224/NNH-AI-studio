import { getTranslations } from "next-intl/server";
import { AlertCircle, Users } from "lucide-react";
import { listAccountsForOwnerAction } from "@/app/actions/owner/plan-grants";
import { EmptyState } from "@/components/ui/empty-state";
import { CustomersTable } from "./_components/customers-table";

/** Owner page: every account's plan, with manual grants for deals billed outside Stripe. */
export default async function OwnerCustomersPage(): Promise<React.ReactElement> {
  const t = await getTranslations("owner_customers");
  const result = await listAccountsForOwnerAction({});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("description")}</p>
      </div>
      {!result.success || result.data === undefined ? (
        <EmptyState icon={AlertCircle} title={t("load_error")} bordered />
      ) : result.data.length === 0 ? (
        <EmptyState icon={Users} title={t("empty_title")} bordered />
      ) : (
        <CustomersTable accounts={result.data} />
      )}
    </div>
  );
}
