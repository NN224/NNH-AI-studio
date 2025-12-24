"use client";

import { useTransition, useState } from "react";
import { RefreshCw, MapPin, Star, AlertCircle, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { syncLocationsAction } from "@/app/actions/locations";
import { signInWithGoogleAction } from "@/app/actions/auth";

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

function EmptyState({
  hasGoogleAccount,
  onSync,
  onConnect,
  isSyncing,
}: {
  hasGoogleAccount: boolean;
  onSync: () => void;
  onConnect: () => void;
  isSyncing: boolean;
}) {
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
        <Button onClick={onConnect} className="mt-6 gap-2">
          <Plus className="h-4 w-4" />
          Connect Google Business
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
        Sync your locations from Google Business Profile to get started.
      </p>
      <Button onClick={onSync} disabled={isSyncing} className="mt-6 gap-2">
        <RefreshCw className={cn("h-4 w-4", isSyncing && "animate-spin")} />
        {isSyncing ? "Syncing..." : "Sync from Google"}
      </Button>
    </div>
  );
}

export function LocationsClient({
  initialLocations,
  hasGoogleAccount,
  error: initialError,
}: LocationsClientProps) {
  const [isPending, startTransition] = useTransition();
  const [locations] = useState<Location[]>(initialLocations);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSync = () => {
    setError(null);
    setSuccessMessage(null);

    startTransition(async () => {
      const result = await syncLocationsAction();

      if (!result.success) {
        setError(result.error ?? "Failed to sync locations");

        // If token expired, prompt to reconnect
        if (result.errorCode === "TOKEN_EXPIRED" || result.errorCode === "NO_GOOGLE_ACCOUNT") {
          setError(result.error ?? "Please reconnect your Google account");
        }
      } else {
        setSuccessMessage(
          result.syncedCount
            ? `Successfully synced ${result.syncedCount} location${result.syncedCount > 1 ? "s" : ""}`
            : "Sync complete. No new locations found."
        );
        // Refresh the page to get updated data
        window.location.reload();
      }
    });
  };

  const handleConnect = () => {
    startTransition(async () => {
      await signInWithGoogleAction();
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
        {hasGoogleAccount && locations.length > 0 && (
          <Button
            onClick={handleSync}
            disabled={isPending}
            variant="outline"
            className="gap-2"
          >
            <RefreshCw className={cn("h-4 w-4", isPending && "animate-spin")} />
            {isPending ? "Syncing..." : "Sync from Google"}
          </Button>
        )}
      </div>

      {/* Error Alert */}
      {error && (
        <div className="flex items-center gap-3 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <p>{error}</p>
          {(error.includes("reconnect") || error.includes("connect")) && (
            <Button
              onClick={handleConnect}
              variant="outline"
              size="sm"
              className="ml-auto shrink-0"
            >
              Reconnect
            </Button>
          )}
        </div>
      )}

      {/* Success Message */}
      {successMessage && (
        <div className="flex items-center gap-3 rounded-lg border border-green-500/50 bg-green-500/10 p-4 text-sm text-green-700 dark:text-green-400">
          <RefreshCw className="h-5 w-5 shrink-0" />
          <p>{successMessage}</p>
        </div>
      )}

      {/* Content */}
      {locations.length === 0 ? (
        <EmptyState
          hasGoogleAccount={hasGoogleAccount}
          onSync={handleSync}
          onConnect={handleConnect}
          isSyncing={isPending}
        />
      ) : (
        <div className="rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-center">Rating</TableHead>
                <TableHead className="text-center">Reviews</TableHead>
                <TableHead className="text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {locations.map((location) => (
                <TableRow key={location.id}>
                  <TableCell className="font-medium">
                    {location.locationName}
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate text-muted-foreground">
                    {formatAddress(location.address as Address)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {location.primaryCategory ?? "—"}
                  </TableCell>
                  <TableCell className="text-center">
                    {location.averageRating ? (
                      <div className="flex items-center justify-center gap-1">
                        <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                        <span>{location.averageRating}</span>
                      </div>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    {location.totalReviewCount ?? 0}
                  </TableCell>
                  <TableCell className="text-right">
                    {location.isSyncing ? (
                      <Badge variant="secondary" className="gap-1">
                        <RefreshCw className="h-3 w-3 animate-spin" />
                        Syncing
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="border-green-500/50 text-green-600 dark:text-green-400"
                      >
                        Active
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Last Sync Info */}
      {locations.length > 0 && locations[0].lastSyncAt && (
        <p className="text-xs text-muted-foreground">
          Last synced:{" "}
          {new Date(locations[0].lastSyncAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      )}
    </div>
  );
}
