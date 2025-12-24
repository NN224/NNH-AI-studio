"use client";

import { useTransition, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, MapPin, Star, Search, Settings } from "lucide-react";
import { cva } from "class-variance-authority";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { syncLocationsAction } from "@/app/actions/locations";

interface Address {
  addressLines?: string[] | null;
  locality?: string | null;
  administrativeArea?: string | null;
  postalCode?: string | null;
  regionCode?: string | null;
}

interface Location {
  id: string;
  locationName: string;
  storeCode?: string | null;
  address: Address | null;
  averageRating: string | null;
  totalReviewCount: number | null;
  primaryCategory: string | null;
  lastSyncAt: Date | null;
  isSyncing: boolean | null;
}

interface LocationsClientProps {
  initialLocations: Location[];
  hasGoogleAccount: boolean;
  error?: string;
}

// Status badge variants using cva
const statusBadgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      status: {
        synced: "bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/30",
        pending: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border border-yellow-500/30",
        syncing: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30",
      },
    },
    defaultVariants: {
      status: "synced",
    },
  }
);

function StatusBadge({ isSyncing, lastSyncAt }: { isSyncing: boolean | null; lastSyncAt: Date | null }) {
  if (isSyncing) {
    return (
      <span className={statusBadgeVariants({ status: "syncing" })}>
        <RefreshCw className="h-3 w-3 animate-spin" />
        Syncing
      </span>
    );
  }

  if (!lastSyncAt) {
    return (
      <span className={statusBadgeVariants({ status: "pending" })}>
        Pending
      </span>
    );
  }

  return (
    <span className={statusBadgeVariants({ status: "synced" })}>
      Synced
    </span>
  );
}

function formatAddress(address: Address | null): string {
  if (!address) return "—";

  const parts: string[] = [];

  if (address.addressLines?.length) {
    parts.push(address.addressLines[0]);
  }
  if (address.locality) {
    parts.push(address.locality);
  }
  if (address.administrativeArea) {
    parts.push(address.administrativeArea);
  }

  return parts.length > 0 ? parts.join(", ") : "—";
}

function EmptyState({ hasGoogleAccount }: { hasGoogleAccount: boolean }) {
  if (!hasGoogleAccount) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/10 p-12 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <MapPin className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="mt-4 text-lg font-semibold">Connect Google Business</h3>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Connect your Google Business Profile to import and manage your locations.
        </p>
        <Button asChild className="mt-6 gap-2">
          <a href="/dashboard/settings?tab=integrations">
            <Settings className="h-4 w-4" />
            Go to Settings
          </a>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/10 p-12 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
        <MapPin className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="mt-4 text-lg font-semibold">No Locations Found</h3>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        Click "Sync Now" to import your locations from Google Business Profile.
      </p>
    </div>
  );
}

export function LocationsClient({
  initialLocations,
  hasGoogleAccount,
  error: initialError,
}: LocationsClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState("");

  // Show initial error as toast
  if (initialError) {
    toast.error(initialError);
  }

  // Filter locations by search query
  const filteredLocations = useMemo(() => {
    if (!searchQuery.trim()) return initialLocations;

    const query = searchQuery.toLowerCase();
    return initialLocations.filter(
      (location) =>
        location.locationName.toLowerCase().includes(query) ||
        location.storeCode?.toLowerCase().includes(query) ||
        location.primaryCategory?.toLowerCase().includes(query)
    );
  }, [initialLocations, searchQuery]);

  const handleSync = () => {
    startTransition(async () => {
      const result = await syncLocationsAction();

      if (!result.success) {
        toast.error(result.error ?? "Failed to sync locations");

        if (result.errorCode === "TOKEN_EXPIRED" || result.errorCode === "NO_GOOGLE_ACCOUNT") {
          toast.error("Please reconnect your Google account in Settings");
        }
      } else {
        toast.success(
          result.syncedCount
            ? `Successfully synced ${result.syncedCount} location${result.syncedCount > 1 ? "s" : ""}`
            : "Sync complete. No new locations found."
        );
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Locations</h1>
          <p className="text-sm text-muted-foreground">
            Manage your Google Business Profile locations
          </p>
        </div>
        {hasGoogleAccount && (
          <Button
            onClick={handleSync}
            disabled={isPending}
            className="gap-2"
          >
            <RefreshCw className={cn("h-4 w-4", isPending && "animate-spin")} />
            {isPending ? "Syncing..." : "Sync Now"}
          </Button>
        )}
      </div>

      {/* Search Bar */}
      {initialLocations.length > 0 && (
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search locations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      )}

      {/* Content */}
      {initialLocations.length === 0 ? (
        <EmptyState hasGoogleAccount={hasGoogleAccount} />
      ) : filteredLocations.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/10 p-12 text-center">
          <Search className="h-8 w-8 text-muted-foreground" />
          <h3 className="mt-4 text-lg font-semibold">No Results Found</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            No locations match "{searchQuery}"
          </p>
          <Button
            variant="outline"
            onClick={() => setSearchQuery("")}
            className="mt-4"
          >
            Clear Search
          </Button>
        </div>
      ) : (
        <div className="rounded-lg border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-semibold">Name</TableHead>
                <TableHead className="font-semibold">Address</TableHead>
                <TableHead className="font-semibold text-center">Rating</TableHead>
                <TableHead className="font-semibold text-center">Reviews</TableHead>
                <TableHead className="font-semibold text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLocations.map((location) => (
                <TableRow key={location.id} className="hover:bg-muted/30">
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{location.locationName}</span>
                      {location.storeCode && (
                        <span className="text-xs text-muted-foreground">
                          Code: {location.storeCode}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[250px]">
                    <span className="text-muted-foreground truncate block">
                      {formatAddress(location.address as Address)}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    {location.averageRating ? (
                      <div className="flex items-center justify-center gap-1">
                        <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                        <span className="font-medium">{location.averageRating}</span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="font-medium">{location.totalReviewCount ?? 0}</span>
                  </TableCell>
                  <TableCell className="text-right">
                    <StatusBadge
                      isSyncing={location.isSyncing}
                      lastSyncAt={location.lastSyncAt}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Stats Footer */}
      {filteredLocations.length > 0 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Showing {filteredLocations.length} of {initialLocations.length} location
            {initialLocations.length !== 1 ? "s" : ""}
          </span>
          {initialLocations[0]?.lastSyncAt && (
            <span>
              Last synced:{" "}
              {new Date(initialLocations[0].lastSyncAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
