"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface BillingAddLocationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  paidLocations: number;
  isAddingLocation: boolean;
  onConfirm: () => void;
  nextMonthlyTotalCents: number;
}

const formatUsd = (cents: number): string => {
  const dollars = cents / 100;
  return `$${Number.isInteger(dollars) ? dollars : dollars.toFixed(2)}`;
};

export function BillingAddLocationDialog({
  open,
  onOpenChange,
  paidLocations,
  isAddingLocation,
  onConfirm,
  nextMonthlyTotalCents,
}: BillingAddLocationDialogProps): React.JSX.Element {
  const t = useTranslations("settings");
  const tPlan = useTranslations("plan");
  const tLocations = useTranslations("locations");

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!isAddingLocation) onOpenChange(next);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{tLocations("add_location")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("billing_feature_locations", { count: paidLocations + 1 })}
            {" · "}
            {tPlan("calculator_total", { interval: t("billing_month") })}:{" "}
            {formatUsd(nextMonthlyTotalCents)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isAddingLocation}>
            {t("cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={isAddingLocation}
            onClick={(e) => {
              e.preventDefault();
              onConfirm();
            }}
          >
            {isAddingLocation ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              tLocations("add_location")
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
