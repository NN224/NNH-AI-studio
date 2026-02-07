import { redirect } from "next/navigation";
import { isOwnerEmail } from "@/lib/config/owner";
import { createClient } from "@/lib/supabase/server";
import {
  getRevenueStats,
  getRevenueByPlan,
  getTopCustomers,
} from "@/app/actions/admin/revenue";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DollarSign, TrendingUp, Users, Activity } from "lucide-react";
import { RevenueLineChart } from "@/components/admin/revenue-line-chart";
import { RevenuePieChart } from "@/components/admin/revenue-pie-chart";
import { TopCustomersTable } from "@/components/admin/top-customers-table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const metadata = {
  title: "Revenue Dashboard | Admin",
  description: "Track MRR, ARR, and subscription revenue",
};

const hasValue = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== "";

interface PageProps {
  searchParams: Promise<{
    period?: string;
  }>;
}

export default async function RevenueDashboardPage({
  searchParams,
}: PageProps): Promise<React.JSX.Element> {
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
  const period =
    (params.period as "7d" | "30d" | "90d" | "1y" | "all") || "30d";

  // Fetch revenue data
  const statsResult = await getRevenueStats({ period });
  const revenueByPlan = await getRevenueByPlan();
  const topCustomers = await getTopCustomers(10);

  // Handle errors gracefully
  if (!statsResult.success || !statsResult.data) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Revenue Dashboard</h1>
        <p className="text-destructive">
          Failed to load revenue data: {statsResult.error}
        </p>
      </div>
    );
  }

  const stats = statsResult.data;

  // Format currency
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Format percentage
  const formatPercent = (value: number): string => {
    return `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`;
  };

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Revenue Dashboard
          </h1>
          <p className="text-muted-foreground">
            Track your monthly recurring revenue and subscription metrics
          </p>
        </div>

        <Tabs defaultValue={period} className="w-auto">
          <TabsList>
            <TabsTrigger value="7d" asChild>
              <a href="?period=7d">7 Days</a>
            </TabsTrigger>
            <TabsTrigger value="30d" asChild>
              <a href="?period=30d">30 Days</a>
            </TabsTrigger>
            <TabsTrigger value="90d" asChild>
              <a href="?period=90d">90 Days</a>
            </TabsTrigger>
            <TabsTrigger value="1y" asChild>
              <a href="?period=1y">1 Year</a>
            </TabsTrigger>
            <TabsTrigger value="all" asChild>
              <a href="?period=all">All Time</a>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">MRR</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(stats.mrr)}
            </div>
            <p className="text-xs text-muted-foreground">
              Monthly Recurring Revenue
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ARR</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(stats.arr)}
            </div>
            <p className="text-xs text-muted-foreground">
              Annual Recurring Revenue
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Subscriptions
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.activeSubscriptions}
            </div>
            <p className="text-xs text-muted-foreground">
              {stats.newSubscriptions} new in period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Growth Rate</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${stats.growthRate >= 0 ? "text-green-600" : "text-red-600"}`}
            >
              {formatPercent(stats.growthRate)}
            </div>
            <p className="text-xs text-muted-foreground">vs. previous period</p>
          </CardContent>
        </Card>
      </div>

      {/* Additional Metrics */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(stats.totalRevenue)}
            </div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              Average Revenue Per User
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(stats.averageRevenuePerUser)}
            </div>
            <p className="text-xs text-muted-foreground">ARPU</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Churn Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${stats.churnRate > 5 ? "text-red-600" : "text-green-600"}`}
            >
              {stats.churnRate.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">
              {stats.canceledSubscriptions} canceled
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Revenue Trend</CardTitle>
            <CardDescription>
              Daily revenue over the selected period
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RevenueLineChart period={period} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Revenue by Plan</CardTitle>
            <CardDescription>Breakdown by subscription tier</CardDescription>
          </CardHeader>
          <CardContent>
            <RevenuePieChart data={revenueByPlan} />
          </CardContent>
        </Card>
      </div>

      {/* Top Customers */}
      <Card>
        <CardHeader>
          <CardTitle>Top Customers</CardTitle>
          <CardDescription>Highest MRR subscribers</CardDescription>
        </CardHeader>
        <CardContent>
          <TopCustomersTable customers={topCustomers} />
        </CardContent>
      </Card>
    </div>
  );
}
