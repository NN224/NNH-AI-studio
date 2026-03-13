import type React from "react";
import { getLocationSettings } from "@/app/data/settings";
import { SettingsClient } from "./settings-client";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { Suspense } from "react";
import SettingsLoading from "./loading";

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
  const data = await getLocationSettings(locationId);

  if (!data) {
    return notFound();
  }

  return (
    <SettingsClient
      locationId={locationId}
      initialSettings={data.location.settings}
      initialDna={data.dna}
      locationName={data.location.locationName}
      lastSyncAt={data.location.lastSyncAt}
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
