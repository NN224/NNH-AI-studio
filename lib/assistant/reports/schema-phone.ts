// lib/assistant/reports/schema-phone.ts
// Google returns the profile phone in local form ("055 997 1917"); schema markup wants the
// country code, so it is written in international (E.164) form when it parses.
import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";

interface SchemaPhone {
  value: string;
  international: boolean;
}

export function internationalPhone(
  raw: string | null,
  regionCode: string | null,
): SchemaPhone {
  const value = (raw ?? "").trim();
  if (value === "") return { value: "", international: false };
  const region = /^[A-Za-z]{2}$/.test(regionCode ?? "")
    ? ((regionCode as string).toUpperCase() as CountryCode)
    : undefined;
  const parsed = parsePhoneNumberFromString(value, region);
  return parsed?.isValid() === true
    ? { value: parsed.number, international: true }
    : { value, international: false };
}
