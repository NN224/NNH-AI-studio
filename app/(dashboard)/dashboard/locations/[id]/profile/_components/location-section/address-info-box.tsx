"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";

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
    <Card size="compact" className="p-3">
      <p className="text-2xs text-muted-foreground mb-1">
        {t("address_managed_on_google")}
      </p>
      <p className="text-sm text-foreground">{formattedAddress}</p>
      {hasCoordinates && (
        <p className="text-2xs text-muted-foreground mt-1 tabular-nums">
          {parseFloat(latitude).toFixed(6)}, {parseFloat(longitude).toFixed(6)}
        </p>
      )}
    </Card>
  );
}
