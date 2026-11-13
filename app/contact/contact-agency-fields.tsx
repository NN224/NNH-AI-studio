"use client";

import type { ChangeEvent, ReactElement } from "react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AGENCY_LOCATION_RANGES,
  type AgencyLocationRange,
} from "@/lib/validations/contact";

interface ContactAgencyFieldsProps {
  company: string;
  locations: AgencyLocationRange | "";
  phone: string;
  onFieldChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onLocationsChange: (locations: AgencyLocationRange) => void;
}

const LABEL = "mb-2 block text-sm font-medium text-foreground";

/** Extra questions shown only for an Agency plan inquiry. */
export function ContactAgencyFields({
  company,
  locations,
  phone,
  onFieldChange,
  onLocationsChange,
}: ContactAgencyFieldsProps): ReactElement {
  const t = useTranslations("contact");

  return (
    <>
      <div>
        <label htmlFor="company" className={LABEL}>
          {t("form_company")}
        </label>
        <Input
          type="text"
          id="company"
          name="company"
          value={company}
          onChange={onFieldChange}
          required
          maxLength={120}
          autoComplete="organization"
          placeholder={t("form_company_placeholder")}
        />
      </div>

      <div>
        <label htmlFor="locations" className={LABEL}>
          {t("form_locations")}
        </label>
        <Select
          name="locations"
          value={locations}
          required
          onValueChange={(value): void =>
            onLocationsChange(value as AgencyLocationRange)
          }
        >
          <SelectTrigger id="locations" className="w-full">
            <SelectValue placeholder={t("form_locations_placeholder")} />
          </SelectTrigger>
          <SelectContent>
            {AGENCY_LOCATION_RANGES.map((range) => (
              <SelectItem key={range} value={range}>
                <bdi dir="ltr">{range}</bdi>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <label htmlFor="phone" className={LABEL}>
          {t("form_phone")}
        </label>
        <Input
          type="tel"
          id="phone"
          name="phone"
          value={phone}
          onChange={onFieldChange}
          maxLength={30}
          dir="ltr"
          autoComplete="tel"
          className="text-start"
          placeholder="+971 50 000 0000"
        />
      </div>
    </>
  );
}
