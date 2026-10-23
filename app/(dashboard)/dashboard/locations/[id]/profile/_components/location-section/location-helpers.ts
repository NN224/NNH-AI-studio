import type { ProfileData } from "../../hooks/use-profile-data";

export function formatAddress(address: ProfileData["address"]): string {
  if (address === null || address === undefined) return "";

  const parts: string[] = [];
  const addressLines = address.addressLines ?? [];
  const locality = address.locality ?? "";
  const administrativeArea = address.administrativeArea ?? "";

  if (addressLines.length > 0) {
    parts.push(...addressLines);
  }

  if (locality !== "") {
    parts.push(locality);
  }

  if (administrativeArea !== "") {
    parts.push(administrativeArea);
  }

  return parts.join(", ");
}

export function getRegionFlag(regionCode: string | undefined | null): string {
  if (regionCode === null || regionCode === undefined || regionCode === "") {
    return "🌍";
  }
  const flags: Record<string, string> = {
    AE: "🇦🇪",
    SA: "🇸🇦",
    EG: "🇪🇬",
    JO: "🇯🇴",
    KW: "🇰🇼",
    QA: "🇶🇦",
    BH: "🇧🇭",
    OM: "🇴🇲",
    LB: "🇱🇧",
    US: "🇺🇸",
    GB: "🇬🇧",
  };
  return flags[regionCode] ?? "🌍";
}
