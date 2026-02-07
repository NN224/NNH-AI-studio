import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Mail,
  Calendar,
  Building2,
  MapPin,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { getUserDetails } from "@/app/actions/admin/users";
import { UserActivityTimeline } from "@/components/admin/user-activity-timeline";
import { isValidUUID } from "@/lib/utils/validation";
import { formatDistanceToNow } from "date-fns";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const hasValue = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== "";

interface UserDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function UserDetailPage({
  params,
}: UserDetailPageProps): Promise<React.JSX.Element> {
  const { id } = await params;

  if (!isValidUUID(id)) {
    notFound();
  }

  const result = await getUserDetails({ userId: id });

  if (!result.success) {
    notFound();
  }

  const { user, accounts, locations, stats } = result.data || {
    user: null,
    accounts: [],
    locations: [],
    stats: {
      totalAccounts: 0,
      totalLocations: 0,
      totalReviews: 0,
      totalAiResponses: 0,
    },
  };

  if (!user) {
    notFound();
  }

  const getStatusBadge = (): React.JSX.Element => {
    if (user.isDeleted) {
      return (
        <Badge variant="destructive" className="text-base px-3 py-1">
          Deleted
        </Badge>
      );
    }
    if (user.isSuspended) {
      return (
        <Badge variant="secondary" className="text-base px-3 py-1">
          Suspended
        </Badge>
      );
    }
    return (
      <Badge variant="default" className="text-base px-3 py-1">
        Active
      </Badge>
    );
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard/admin/users">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">User Details</h1>
            <p className="text-muted-foreground mt-1">{user.email}</p>
          </div>
        </div>
        {getStatusBadge()}
      </div>

      {/* Overview Card */}
      <Card>
        <CardHeader>
          <CardTitle>Overview</CardTitle>
          <CardDescription>Basic user information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-sm font-medium">Email</p>
                <p className="text-sm text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-sm font-medium">Joined</p>
                <p className="text-sm text-muted-foreground">
                  {formatDistanceToNow(new Date(user.createdAt), {
                    addSuffix: true,
                  })}
                </p>
              </div>
            </div>
          </div>
          {hasValue(user.fullName) && (
            <div>
              <p className="text-sm font-medium">Full Name</p>
              <p className="text-sm text-muted-foreground">{user.fullName}</p>
            </div>
          )}
          <div>
            <p className="text-sm font-medium">Subscription</p>
            <Badge variant="outline" className="mt-1">
              {user.subscriptionTier.toUpperCase()}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Statistics Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Google Accounts
            </CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalAccounts}</div>
            <p className="text-xs text-muted-foreground">Connected accounts</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Locations</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalLocations}</div>
            <p className="text-xs text-muted-foreground">Business locations</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Reviews</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalReviews}</div>
            <p className="text-xs text-muted-foreground">Total reviews</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">AI Responses</CardTitle>
            <Sparkles className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalAiResponses}</div>
            <p className="text-xs text-muted-foreground">AI-powered replies</p>
          </CardContent>
        </Card>
      </div>

      {/* Google Accounts */}
      {accounts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Google Accounts</CardTitle>
            <CardDescription>
              Connected Google Business accounts
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {accounts.map((account) => (
                <div
                  key={account.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div className="flex items-center gap-3">
                    <Building2 className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{"Google Account"}</p>
                      <p className="text-xs text-muted-foreground">
                        {account.googleEmail}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline">
                    {locations.filter((l) => l.accountId === account.id).length}{" "}
                    locations
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Locations */}
      {locations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Business Locations</CardTitle>
            <CardDescription>
              Managed locations ({locations.length})
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {locations.slice(0, 5).map((location) => (
                <div
                  key={location.id}
                  className="flex items-center gap-3 rounded-lg border p-3"
                >
                  <MapPin className="h-5 w-5 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">
                      {location.locationName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {String(location.address ?? "")}
                    </p>
                  </div>
                </div>
              ))}
              {locations.length > 5 && (
                <p className="text-sm text-muted-foreground text-center pt-2">
                  +{locations.length - 5} more locations
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Activity Timeline */}
      <Suspense fallback={<Skeleton className="h-96" />}>
        <UserActivityTimeline userId={id} />
      </Suspense>
    </div>
  );
}
