export interface ServiceAreaPlaceLike {
  placeId?: string | null;
  placeName?: string | null;
}

export interface ServiceAreaLike {
  businessType?:
    | "CUSTOMER_LOCATION_ONLY"
    | "CUSTOMER_AND_BUSINESS_LOCATION"
    | null;
  places?: {
    places?: ServiceAreaPlaceLike[] | null;
    placeInfos?: ServiceAreaPlaceLike[] | null;
  } | null;
  regionCode?: string | null;
}

export interface NormalizedServiceArea {
  businessType?: "CUSTOMER_LOCATION_ONLY" | "CUSTOMER_AND_BUSINESS_LOCATION";
  places?: { places?: Array<{ placeId?: string; placeName?: string }> };
  regionCode?: string;
}

function asServiceAreaLike(
  serviceArea: unknown,
): ServiceAreaLike | null | undefined {
  if (
    serviceArea === null ||
    serviceArea === undefined ||
    typeof serviceArea !== "object"
  ) {
    return serviceArea as null | undefined;
  }

  return serviceArea as ServiceAreaLike;
}

function normalizePlace(
  place: ServiceAreaPlaceLike | null | undefined,
): { placeId?: string; placeName?: string } | null {
  if (place === null || place === undefined) {
    return null;
  }

  const placeId = place.placeId?.trim();
  const placeName = place.placeName?.trim();

  if ((placeId ?? "") === "" && (placeName ?? "") === "") {
    return null;
  }

  return {
    ...((placeId ?? "") !== "" ? { placeId } : {}),
    ...((placeName ?? "") !== "" ? { placeName } : {}),
  };
}

export function getServiceAreaPlaces(
  serviceArea: unknown,
): Array<{ placeId?: string; placeName?: string }> {
  const parsedServiceArea = asServiceAreaLike(serviceArea);
  const rawPlaces =
    parsedServiceArea?.places?.places ??
    parsedServiceArea?.places?.placeInfos ??
    [];

  return rawPlaces
    .map(normalizePlace)
    .filter(
      (place): place is { placeId?: string; placeName?: string } =>
        place !== null,
    );
}

export function normalizeServiceArea(
  serviceArea: unknown,
): NormalizedServiceArea | null {
  const parsedServiceArea = asServiceAreaLike(serviceArea);

  if (parsedServiceArea === null || parsedServiceArea === undefined) {
    return null;
  }

  const businessType = parsedServiceArea.businessType ?? undefined;
  const regionCode = parsedServiceArea.regionCode?.trim();
  const places = getServiceAreaPlaces(parsedServiceArea);

  if (
    businessType === undefined &&
    (regionCode ?? "") === "" &&
    places.length === 0
  ) {
    return null;
  }

  return {
    ...(businessType !== undefined ? { businessType } : {}),
    ...(places.length > 0 ? { places: { places } } : {}),
    ...((regionCode ?? "") !== "" ? { regionCode } : {}),
  };
}

export function toGoogleServiceArea(serviceArea: unknown): {
  businessType?: "CUSTOMER_LOCATION_ONLY" | "CUSTOMER_AND_BUSINESS_LOCATION";
  places?: {
    placeInfos?: Array<{ placeId?: string; placeName?: string }>;
  };
  regionCode?: string;
} | null {
  const normalized = normalizeServiceArea(serviceArea);

  if (normalized === null) {
    return null;
  }

  const places = normalized.places?.places ?? [];

  return {
    ...(normalized.businessType !== undefined
      ? { businessType: normalized.businessType }
      : {}),
    ...(places.length > 0
      ? {
          places: {
            placeInfos: places.map((place) => ({
              ...((place.placeId ?? "") !== ""
                ? { placeId: place.placeId }
                : {}),
              ...((place.placeName ?? "") !== ""
                ? { placeName: place.placeName }
                : {}),
            })),
          },
        }
      : {}),
    ...((normalized.regionCode ?? "") !== ""
      ? { regionCode: normalized.regionCode }
      : {}),
  };
}
