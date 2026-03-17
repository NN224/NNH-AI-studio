import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { isOwnerEmail } from "@/lib/config/owner";
import { listSubscriptions } from "@/app/actions/admin/revenue";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  CustomSelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, ChevronLeft, ChevronRight, DollarSign } from "lucide-react";
import Link from "next/link";
import { formatLocaleDate } from "@/lib/utils";

export const metadata = {
  title: "Subscriptions | Admin",
  description: "Manage customer subscriptions",
};

const hasValue = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== "";

interface PageProps {
  searchParams: Promise<{
    page?: string;
    status?: string;
    tier?: string;
    search?: string;
  }>;
}

export async function SubscriptionsPage({
  searchParams,
}: PageProps): Promise<React.JSX.Element> {
  const locale = await getLocale();
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  const userEmail = user?.email ?? null;
  if (error || !hasValue(userEmail) || !isOwnerEmail(userEmail)) {
    redirect("/dashboard");
  }

  const params = await searchParams;
  const pageParam = hasValue(params.page) ? params.page : "1";
  const parsedPage = Number.parseInt(pageParam, 10);
  const page = Number.isNaN(parsedPage) ? 1 : parsedPage;
  const statusParam = hasValue(params.status) ? params.status : "all";
  const status = statusParam as
    | "active"
    | "canceled"
    | "past_due"
    | "trialing"
    | "all";
  const tierParam = hasValue(params.tier) ? params.tier : "all";
  const tier = tierParam as "free" | "starter" | "pro" | "agency" | "all";
  const searchParam = params.search ?? "";
  const search = hasValue(searchParam) ? searchParam : "";

  // Fetch subscriptions
  const result = await listSubscriptions({
    page,
    limit: 20,
    status,
    tier,
    search,
  });

  if (!result.success || !result.data) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Subscriptions</h1>
        <p className="text-destructive">Failed to load subscriptions</p>
      </div>
    );
  }

  const { subscriptions: subs, pagination } = result.data;

  // Build URL for filters
  const buildUrl = (updates: Record<string, string>): string => {
    const newParams = new URLSearchParams();
    const currentPage = updates.page || page.toString();
    const currentStatus =
      updates.status !== undefined ? updates.status : status;
    const currentTier = updates.tier !== undefined ? updates.tier : tier;
    const currentSearch =
      updates.search !== undefined ? updates.search : search;

    if (currentPage !== "1") newParams.set("page", currentPage);
    if (currentStatus !== "all") newParams.set("status", currentStatus);
    if (currentTier !== "all") newParams.set("tier", currentTier);
    if (currentSearch) newParams.set("search", currentSearch);

    const queryString = newParams.toString();
    return `/dashboard/admin/subscriptions${queryString ? `?${queryString}` : ""}`;
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "trialing":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "past_due":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "canceled":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300";
    }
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

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date: Date): string => {
    return formatLocaleDate(date, locale, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Subscriptions</h1>
        <p className="text-muted-foreground">
          Manage customer subscriptions and billing
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pagination.total}</div>
            <p className="text-xs text-muted-foreground">subscriptions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {subs.filter((s) => s.status === "active").length}
            </div>
            <p className="text-xs text-muted-foreground">currently active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Canceled</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {subs.filter((s) => s.status === "canceled").length}
            </div>
            <p className="text-xs text-muted-foreground">canceled this page</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Past Due</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {subs.filter((s) => s.status === "past_due").length}
            </div>
            <p className="text-xs text-muted-foreground">need attention</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 md:flex-row">
            {/* Search */}
            <div className="flex-1">
              <form action={buildUrl({ page: "1", search })}>
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by email or customer name..."
                    name="search"
                    defaultValue={search}
                    className="pl-8"
                  />
                </div>
              </form>
            </div>

            {/* Status Filter */}
            <div className="w-[180px]">
              <Select value={status} onValueChange={() => {}}>
                <SelectTrigger>
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <CustomSelectContent>
                  <Link href={buildUrl({ page: "1", status: "all" })}>
                    <SelectItem value="all">All Status</SelectItem>
                  </Link>
                  <Link href={buildUrl({ page: "1", status: "active" })}>
                    <SelectItem value="active">Active</SelectItem>
                  </Link>
                  <Link href={buildUrl({ page: "1", status: "trialing" })}>
                    <SelectItem value="trialing">Trialing</SelectItem>
                  </Link>
                  <Link href={buildUrl({ page: "1", status: "past_due" })}>
                    <SelectItem value="past_due">Past Due</SelectItem>
                  </Link>
                  <Link href={buildUrl({ page: "1", status: "canceled" })}>
                    <SelectItem value="canceled">Canceled</SelectItem>
                  </Link>
                </CustomSelectContent>
              </Select>
            </div>

            {/* Tier Filter */}
            <div className="w-[180px]">
              <Select value={tier} onValueChange={() => {}}>
                <SelectTrigger>
                  <SelectValue placeholder="Plan" />
                </SelectTrigger>
                <CustomSelectContent>
                  <Link href={buildUrl({ page: "1", tier: "all" })}>
                    <SelectItem value="all">All Plans</SelectItem>
                  </Link>
                  <Link href={buildUrl({ page: "1", tier: "starter" })}>
                    <SelectItem value="starter">Starter</SelectItem>
                  </Link>
                  <Link href={buildUrl({ page: "1", tier: "pro" })}>
                    <SelectItem value="pro">Pro</SelectItem>
                  </Link>
                  <Link href={buildUrl({ page: "1", tier: "agency" })}>
                    <SelectItem value="agency">Agency</SelectItem>
                  </Link>
                </CustomSelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Subscriptions Table */}
      <Card>
        <CardHeader>
          <CardTitle>Subscriptions</CardTitle>
        </CardHeader>
        <CardContent>
          {subs.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No subscriptions found</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">MRR</TableHead>
                    <TableHead>Current Period</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subs.map((sub) => (
                    <TableRow key={sub.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {hasValue(sub.fullName) ? sub.fullName : "No name"}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {sub.email}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={getTierColor(sub.tier)}
                        >
                          {sub.tier.charAt(0).toUpperCase() + sub.tier.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={getStatusColor(sub.status)}
                        >
                          {sub.status.replace("_", " ")}
                        </Badge>
                        {sub.cancelAtPeriodEnd === true && (
                          <Badge variant="outline" className="ml-2">
                            Canceling
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(sub.amount ?? 0)}
                      </TableCell>
                      <TableCell className="text-sm">
                        <div>{formatDate(sub.currentPeriodStart)}</div>
                        <div className="text-muted-foreground">
                          → {formatDate(sub.currentPeriodEnd)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Link href={`/dashboard/admin/subscriptions/${sub.id}`}>
                          <Button variant="outline" size="sm">
                            View Details
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    Showing {(page - 1) * 20 + 1} to{" "}
                    {Math.min(page * 20, pagination.total)} of{" "}
                    {pagination.total} subscriptions
                  </div>
                  <div className="flex gap-2">
                    {page > 1 && (
                      <Link href={buildUrl({ page: (page - 1).toString() })}>
                        <Button variant="outline" size="sm">
                          <ChevronLeft className="h-4 w-4 mr-1" />
                          Previous
                        </Button>
                      </Link>
                    )}
                    {page < pagination.totalPages && (
                      <Link href={buildUrl({ page: (page + 1).toString() })}>
                        <Button variant="outline" size="sm">
                          Next
                          <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export { SubscriptionsPage as default };
