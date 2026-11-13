"use client";

import { useLocale, useTranslations } from "next-intl";
import type { listAccountsForOwnerAction } from "@/app/actions/owner/plan-grants";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getMaxLocations,
  normalizePlan,
} from "@/lib/config/subscription-plans";
import { isManualPlanExpired } from "@/lib/billing/manual-plan";
import { getBcp47Locale } from "@/lib/i18n/locale";
import { GrantPlanDialog } from "./grant-plan-dialog";
import { RevokePlanButton } from "./revoke-plan-button";

export type OwnerAccount = NonNullable<
  Awaited<ReturnType<typeof listAccountsForOwnerAction>>["data"]
>[number];

interface CustomersTableProps {
  accounts: OwnerAccount[];
}

function BillingCell({
  account,
}: {
  account: OwnerAccount;
}): React.ReactElement {
  const t = useTranslations("owner_customers");
  const locale = useLocale();
  if (account.hasStripeSubscription)
    return <Badge>{t("billing_stripe")}</Badge>;
  if (account.manualPlanUntil === null) {
    return <span className="text-muted-foreground">{t("billing_none")}</span>;
  }
  // Server action results cross the wire; rebuild the Date before formatting.
  const until = new Date(account.manualPlanUntil);
  const date = new Intl.DateTimeFormat(getBcp47Locale(locale), {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(until);
  return isManualPlanExpired(until, new Date()) ? (
    <Badge variant="destructive">{t("billing_manual_ended", { date })}</Badge>
  ) : (
    <Badge variant="outline">{t("billing_manual_until", { date })}</Badge>
  );
}

function CustomerRow({
  account,
}: {
  account: OwnerAccount;
}): React.ReactElement {
  const t = useTranslations("owner_customers");
  const plan = normalizePlan(account.tier);
  const cap = getMaxLocations(account.tier, account.paidLocations);
  const isManual = account.manualPlanUntil !== null;

  return (
    <TableRow>
      <TableCell>
        <div className="font-medium">{account.email}</div>
        {account.fullName !== null && (
          <div className="text-xs text-muted-foreground">
            {account.fullName}
          </div>
        )}
      </TableCell>
      <TableCell>{t(`plan_${plan}`)}</TableCell>
      <TableCell>
        {t("locations_used", {
          used: account.locationCount,
          cap: cap === Infinity ? t("unlimited") : cap,
        })}
      </TableCell>
      <TableCell>
        <BillingCell account={account} />
      </TableCell>
      <TableCell>
        {account.hasStripeSubscription ? (
          <span className="text-xs text-muted-foreground">
            {t("managed_in_stripe")}
          </span>
        ) : (
          <div className="flex flex-wrap gap-2">
            <GrantPlanDialog account={account} />
            {isManual && <RevokePlanButton profileId={account.id} />}
          </div>
        )}
      </TableCell>
    </TableRow>
  );
}

export function CustomersTable({
  accounts,
}: CustomersTableProps): React.ReactElement {
  const t = useTranslations("owner_customers");
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("col_account")}</TableHead>
          <TableHead>{t("col_plan")}</TableHead>
          <TableHead>{t("col_locations")}</TableHead>
          <TableHead>{t("col_billing")}</TableHead>
          <TableHead>{t("col_actions")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {accounts.map((account) => (
          <CustomerRow key={account.id} account={account} />
        ))}
      </TableBody>
    </Table>
  );
}
