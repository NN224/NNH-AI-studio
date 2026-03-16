"use client";

import { useLocale } from "next-intl";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatLocaleDate } from "@/lib/utils";

interface TopCustomer {
  profileId: string;
  email: string;
  fullName: string | null;
  tier: string;
  mrr: number;
  subscriptionStart: Date;
  status: string;
}

interface TopCustomersTableProps {
  customers: TopCustomer[];
}

export function TopCustomersTable({
  customers,
}: TopCustomersTableProps): React.JSX.Element {
  const locale = useLocale();

  if (customers.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">No active subscriptions yet</p>
      </div>
    );
  }

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date: Date): string => {
    return formatLocaleDate(date, locale, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getTierColor = (tier: string): string => {
    switch (tier.toLowerCase()) {
      case "agency":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300";
      case "pro":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "starter":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300";
    }
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Customer</TableHead>
          <TableHead>Plan</TableHead>
          <TableHead className="text-right">MRR</TableHead>
          <TableHead>Since</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {customers.map((customer) => (
          <TableRow key={customer.profileId}>
            <TableCell>
              <div>
                <div className="font-medium">
                  {customer.fullName ?? "No name"}
                </div>
                <div className="text-sm text-muted-foreground">
                  {customer.email}
                </div>
              </div>
            </TableCell>
            <TableCell>
              <Badge variant="outline" className={getTierColor(customer.tier)}>
                {customer.tier.charAt(0).toUpperCase() + customer.tier.slice(1)}
              </Badge>
            </TableCell>
            <TableCell className="text-right font-medium">
              {formatCurrency(customer.mrr)}
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {formatDate(customer.subscriptionStart)}
            </TableCell>
            <TableCell>
              <Badge
                variant={customer.status === "active" ? "default" : "secondary"}
              >
                {customer.status}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
