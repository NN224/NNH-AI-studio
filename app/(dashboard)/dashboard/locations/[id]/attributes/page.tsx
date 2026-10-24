import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { eq } from "drizzle-orm";
import { getLocation } from "@/app/data/locations";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { AttributesClient } from "./attributes-client";
import AttributesLoading from "./loading";

interface AttributesPageProps {
  params: Promise<{
    id: string;
  }>;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("attributes");
  return { title: t("business_attributes") };
}

async function AttributesDataFetcher({
  locationId,
}: {
  locationId: string;
}): Promise<React.JSX.Element> {
  const [location, accountRows] = await Promise.all([
    getLocation(locationId),
    db
      .select({ status: googleAccounts.status })
      .from(googleAccounts)
      .innerJoin(locations, eq(locations.accountId, googleAccounts.id))
      .where(eq(locations.id, locationId))
      .limit(1),
  ]);

  if (!location) {
    notFound();
  }

  const googleStatus = accountRows[0]?.status ?? "disconnected";
  const isGoogleExpired = googleStatus !== "connected";

  const address = location.address as { regionCode?: string | null } | null;
  const regionCode =
    address?.regionCode !== null &&
    address?.regionCode !== undefined &&
    address.regionCode.trim() !== ""
      ? address.regionCode
      : "AE";

  return (
    <AttributesClient
      locationId={location.id}
      locationName={location.locationName}
      primaryCategoryId={location.primaryCategoryId}
      regionCode={regionCode}
      isGoogleExpired={isGoogleExpired}
    />
  );
}

export default async function AttributesPage({
  params,
}: AttributesPageProps): Promise<React.JSX.Element> {
  const { id: locationId } = await params;

  return (
    <Suspense fallback={<AttributesLoading />}>
      <AttributesDataFetcher locationId={locationId} />
    </Suspense>
  );
}
