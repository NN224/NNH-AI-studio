"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { revokePlanAction } from "@/app/actions/owner/plan-grants";
import { Button } from "@/components/ui/button";

interface RevokePlanButtonProps {
  profileId: string;
}

/** Two clicks: Revoke, then Confirm revoke (or Cancel). */
export function RevokePlanButton({
  profileId,
}: RevokePlanButtonProps): React.ReactElement {
  const t = useTranslations("owner_customers");
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  const revoke = (): void => {
    startTransition(async () => {
      const result = await revokePlanAction({ profileId });
      if (!result.success) {
        toast.error(result.error ?? t("error"));
        return;
      }
      toast.success(t("revoked"));
      setConfirming(false);
      router.refresh();
    });
  };

  if (!confirming) {
    return (
      <Button variant="ghost" size="sm" onClick={() => setConfirming(true)}>
        {t("revoke")}
      </Button>
    );
  }

  return (
    <>
      <Button
        variant="destructive"
        size="sm"
        onClick={revoke}
        disabled={pending}
      >
        {t("revoke_confirm")}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setConfirming(false)}
        disabled={pending}
      >
        {t("cancel")}
      </Button>
    </>
  );
}
