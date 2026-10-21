import type React from "react";
import { getLocationSettings } from "@/app/data/settings";
import { SettingsClient } from "./settings-client";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { Suspense } from "react";
import SettingsLoading from "./loading";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export const metadata: Metadata = {
  title: "Location Settings | NNH AI Studio",
  description: "Manage your location settings and Business DNA",
};

interface SettingsPageProps {
  params: Promise<{
    id: string;
  }>;
}

async function SettingsDataFetcher({
  locationId,
}: {
  locationId: string;
}): Promise<React.ReactElement> {
  const [data, accountRows] = await Promise.all([
    getLocationSettings(locationId),
    db
      .select({ status: googleAccounts.status })
      .from(googleAccounts)
      .innerJoin(locations, eq(locations.accountId, googleAccounts.id))
      .where(eq(locations.id, locationId))
      .limit(1),
  ]);

  if (!data) {
    return notFound();
  }

  const googleStatus = accountRows[0]?.status ?? "disconnected";
  const isGoogleExpired = googleStatus !== "connected";

  return (
    <SettingsClient
      locationId={locationId}
      initialDna={data.dna}
      locationName={data.location.locationName}
      lastSyncAt={data.location.lastSyncAt}
      isGoogleExpired={isGoogleExpired}
    />
  );
}

export default async function SettingsPage({
  params,
}: SettingsPageProps): Promise<React.ReactElement> {
  const { id: locationId } = await params;

  return (
    <Suspense fallback={<SettingsLoading />}>
      <SettingsDataFetcher locationId={locationId} />
    </Suspense>
  );
}
