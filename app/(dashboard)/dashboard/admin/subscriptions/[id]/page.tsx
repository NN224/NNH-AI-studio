import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { isOwnerEmail } from "@/lib/config/owner";
import { getSubscription } from "@/app/actions/admin/revenue";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  User,
  CreditCard,
  Calendar,
  DollarSign,
  Mail,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SubscriptionActions } from "@/components/admin/subscription-actions";
import { formatLocaleDate } from "@/lib/utils";

export const metadata = {
  title: "Subscription Details | Admin",
  description: "View and manage subscription",
};

const hasValue = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== "";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function SubscriptionDetailPage({
  params,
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

  const { id } = await params;

  // Fetch subscription details
  const result = await getSubscription({ subscriptionId: id });

  if (!result.success || !result.data) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Subscription Not Found</h1>
        <p className="text-muted-foreground">
          This subscription could not be found
        </p>
        <Link href="/dashboard/admin/subscriptions">
          <Button className="mt-4">Back to Subscriptions</Button>
        </Link>
      </div>
    );
  }

  const sub = result.data;
  const avatarUrl = hasValue(sub.avatarUrl) ? sub.avatarUrl : undefined;
  const displayName = hasValue(sub.fullName) ? sub.fullName : "No Name";
  const monthlyAmount = sub.amount ?? 0;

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
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const formatDate = (date: Date): string => {
    return formatLocaleDate(date, locale, {
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDateShort = (date: Date): string => {
    return formatLocaleDate(date, locale, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/admin/subscriptions">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Subscription Details
            </h1>
            <p className="text-muted-foreground">
              Manage customer subscription and billing
            </p>
          </div>
        </div>

        <SubscriptionActions subscriptionId={id} status={sub.status} />
      </div>

      {/* Customer Info */}
      <Card>
        <CardHeader>
          <CardTitle>Customer Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={avatarUrl} />
              <AvatarFallback>
                <User className="h-8 w-8" />
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-3">
              <div>
                <div className="flex items-center gap-3">
                  <h3 className="text-xl font-semibold">{displayName}</h3>
                  <Badge
                    variant="outline"
                    className={getStatusColor(sub.status)}
                  >
                    {sub.status.replace("_", " ")}
                  </Badge>
                  <Badge variant="outline" className={getTierColor(sub.tier)}>
                    {sub.tier.charAt(0).toUpperCase() + sub.tier.slice(1)}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground mt-1">
                  <Mail className="h-4 w-4" />
                  <span>{sub.email}</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Subscription Details */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Plan Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Plan Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="text-sm text-muted-foreground">Current Plan</div>
              <div className="text-2xl font-bold">
                {sub.tier.charAt(0).toUpperCase() + sub.tier.slice(1)}
              </div>
            </div>

            <Separator />

            <div>
              <div className="text-sm text-muted-foreground">
                Monthly Recurring Revenue
              </div>
              <div className="text-2xl font-bold">
                {formatCurrency(monthlyAmount)}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Billed monthly
              </div>
            </div>

            <Separator />

            <div>
              <div className="text-sm text-muted-foreground">Stripe IDs</div>
              <div className="space-y-1 mt-2">
                <div className="text-xs">
                  <span className="text-muted-foreground">Subscription:</span>
                  <code className="ml-2 text-xs bg-muted px-1 py-0.5 rounded">
                    {sub.stripeSubscriptionId}
                  </code>
                </div>
                <div className="text-xs">
                  <span className="text-muted-foreground">Customer:</span>
                  <code className="ml-2 text-xs bg-muted px-1 py-0.5 rounded">
                    {sub.stripeCustomerId}
                  </code>
                </div>
                <div className="text-xs">
                  <span className="text-muted-foreground">Price:</span>
                  <code className="ml-2 text-xs bg-muted px-1 py-0.5 rounded">
                    {sub.stripePriceId}
                  </code>
                </div>
              </div>
            </div>

            {sub.cancelAtPeriodEnd === true && (
              <>
                <Separator />
                <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                  <div className="text-sm font-medium text-yellow-800 dark:text-yellow-300">
                    ⚠️ Scheduled for Cancellation
                  </div>
                  <div className="text-xs text-yellow-700 dark:text-yellow-400 mt-1">
                    This subscription will be canceled at the end of the current
                    billing period
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Billing Timeline */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Billing Timeline
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="text-sm text-muted-foreground">Created</div>
              <div className="font-medium">{formatDate(sub.createdAt)}</div>
            </div>

            <Separator />

            <div>
              <div className="text-sm text-muted-foreground">
                Current Period Start
              </div>
              <div className="font-medium">
                {formatDateShort(sub.currentPeriodStart)}
              </div>
            </div>

            <div>
              <div className="text-sm text-muted-foreground">
                Current Period End
              </div>
              <div className="font-medium">
                {formatDateShort(sub.currentPeriodEnd)}
              </div>
            </div>

            <Separator />

            {sub.trialStart !== null && sub.trialEnd !== null && (
              <>
                <div>
                  <div className="text-sm text-muted-foreground">
                    Trial Period
                  </div>
                  <div className="font-medium">
                    {formatDateShort(sub.trialStart)} →{" "}
                    {formatDateShort(sub.trialEnd)}
                  </div>
                </div>
                <Separator />
              </>
            )}

            {sub.canceledAt !== null && (
              <>
                <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                  <div className="text-sm font-medium text-red-800 dark:text-red-300">
                    Canceled
                  </div>
                  <div className="text-xs text-red-700 dark:text-red-400 mt-1">
                    {formatDate(sub.canceledAt)}
                  </div>
                </div>
              </>
            )}

            <div>
              <div className="text-sm text-muted-foreground">Last Updated</div>
              <div className="font-medium">{formatDate(sub.updatedAt)}</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Revenue Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <div className="text-sm text-muted-foreground">Monthly Value</div>
              <div className="text-2xl font-bold">
                {formatCurrency(monthlyAmount)}
              </div>
            </div>

            <div>
              <div className="text-sm text-muted-foreground">Annual Value</div>
              <div className="text-2xl font-bold">
                {formatCurrency(monthlyAmount * 12)}
              </div>
            </div>

            <div>
              <div className="text-sm text-muted-foreground">
                Lifetime Value (Est.)
              </div>
              <div className="text-2xl font-bold">
                {formatCurrency(
                  monthlyAmount *
                    Math.max(
                      1,
                      Math.floor(
                        (Date.now() - new Date(sub.createdAt).getTime()) /
                          (1000 * 60 * 60 * 24 * 30),
                      ),
                    ),
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
