import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getLocation } from "@/app/data/locations";
import { getLocationListings } from "@/app/data/listings";
import { decideBusinessType } from "@/lib/business-dna/business-type";
import { storedLocationToGoogle } from "@/lib/business-dna/stored-location";
import { listingDetails } from "@/lib/listings/details";
import { platformsFor } from "@/lib/listings/platforms";
import { ListingsClient } from "./_components/listings-client";
import ListingsLoading from "./loading";

export const metadata: Metadata = {
  title: "Listings | NNH AI Studio",
  description: "Add your venue to platforms beyond Google",
};

interface ListingsPageProps {
  params: Promise<{ id: string }>;
}

async function ListingsDataFetcher({
  locationId,
}: {
  locationId: string;
}): Promise<React.JSX.Element> {
  const [location, listings] = await Promise.all([
    getLocation(locationId),
    getLocationListings(locationId),
  ]);

  if (!location) {
    notFound();
  }

  const businessType = decideBusinessType({
    categories: storedLocationToGoogle(location, location.googleLocationId)
      .categories,
    title: location.locationName,
  });

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10">
      <ListingsClient
        locationId={locationId}
        platforms={platformsFor(businessType)}
        details={listingDetails(location)}
        listings={listings}
      />
    </div>
  );
}

export default async function ListingsPage({
  params,
}: ListingsPageProps): Promise<React.JSX.Element> {
  const { id: locationId } = await params;

  return (
    <Suspense fallback={<ListingsLoading />}>
      <ListingsDataFetcher locationId={locationId} />
    </Suspense>
  );
}
