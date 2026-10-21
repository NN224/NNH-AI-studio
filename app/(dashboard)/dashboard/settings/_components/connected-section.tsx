"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { GoogleConnectionCard } from "@/components/settings/google-connection-card";

export function ConnectedSection(): React.JSX.Element {
  const t = useTranslations("settings");

  return (
    <section id="connected" className="space-y-5 pt-8 border-t border-white/5">
      <div>
        <h2 className="text-lg font-medium text-white tracking-tight">
          {t("connected_accounts")}
        </h2>
        <p className="text-sm text-zinc-500 mt-0.5">
          {t("connected_accounts_desc")}
        </p>
      </div>

      <GoogleConnectionCard />
    </section>
  );
}
