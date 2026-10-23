"use client";

import type React from "react";
import { useTranslations } from "next-intl";

interface AddressInfoBoxProps {
  formattedAddress: string;
  latitude: string;
  longitude: string;
  hasCoordinates: boolean;
}

export function AddressInfoBox({
  formattedAddress,
  latitude,
  longitude,
  hasCoordinates,
}: AddressInfoBoxProps): React.JSX.Element {
  const t = useTranslations("profile");

  return (
    <div className="p-3 bg-muted/30 rounded-lg border border-ui-12/5">
      <p className="text-2xs text-muted-foreground mb-1">
        {t("address_managed_on_google")}
      </p>
      <p className="text-sm text-foreground">{formattedAddress}</p>
      {hasCoordinates && (
        <p className="text-2xs text-muted-foreground mt-1">
          {parseFloat(latitude).toFixed(6)}, {parseFloat(longitude).toFixed(6)}
        </p>
      )}
    </div>
  );
}
