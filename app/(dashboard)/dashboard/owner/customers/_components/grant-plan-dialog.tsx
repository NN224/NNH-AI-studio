"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { grantPlanAction } from "@/app/actions/owner/plan-grants";
import type { ManualPlan } from "@/lib/billing/manual-plan";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { OwnerAccount } from "./customers-table";

interface GrantPlanDialogProps {
  account: OwnerAccount;
}

export function GrantPlanDialog({
  account,
}: GrantPlanDialogProps): React.ReactElement {
  const t = useTranslations("owner_customers");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [plan, setPlan] = useState<ManualPlan>("agency");
  const [locations, setLocations] = useState(
    String(Math.max(account.locationCount, 1)),
  );
  const [until, setUntil] = useState("");
  const [pending, startTransition] = useTransition();

  const submit = (): void => {
    startTransition(async () => {
      const result = await grantPlanAction({
        profileId: account.id,
        plan,
        locations: plan === "pro" ? Number(locations) : undefined,
        until,
      });
      if (!result.success) {
        toast.error(result.error ?? t("error"));
        return;
      }
      toast.success(t("granted"));
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          {t("grant")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t("grant_title", { email: account.email })}
          </DialogTitle>
          <DialogDescription>{t("grant_description")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="grant-plan">{t("field_plan")}</Label>
            <Select
              value={plan}
              onValueChange={(value) => setPlan(value as ManualPlan)}
            >
              <SelectTrigger id="grant-plan" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="agency">{t("plan_agency")}</SelectItem>
                <SelectItem value="pro">{t("plan_pro")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {plan === "pro" && (
            <div className="space-y-2">
              <Label htmlFor="grant-locations">{t("field_locations")}</Label>
              <Input
                id="grant-locations"
                type="number"
                inputMode="numeric"
                min={1}
                max={1000}
                value={locations}
                onChange={(event) => setLocations(event.target.value)}
              />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="grant-until">{t("field_until")}</Label>
            <Input
              id="grant-until"
              type="date"
              value={until}
              onChange={(event) => setUntil(event.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            {t("cancel")}
          </Button>
          <Button onClick={submit} disabled={pending || until === ""}>
            {t("confirm_grant")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
