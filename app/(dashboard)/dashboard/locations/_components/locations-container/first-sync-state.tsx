"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/card";

export function FirstSyncState(): React.JSX.Element {
  const t = useTranslations("locations");

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card
        size="compact"
        className="items-center justify-center px-8 py-16 text-center"
      >
        <div className="relative mb-6">
          <div className="absolute inset-0 rounded-full bg-primary/20 blur-xl animate-pulse" />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-border bg-ui-2/80">
            <RefreshCw className="h-10 w-10 text-primary animate-spin" />
          </div>
        </div>
        <h3 className="mb-2 text-xl font-semibold text-ui-12">
          {t("syncing_business")}
        </h3>
        <p className="mb-4 max-w-md text-sm text-ui-7">
          {t("syncing_business_desc")}
        </p>
        {/* Skeleton Cards */}
        <div className="w-full max-w-2xl space-y-3 mt-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 bg-ui-3/50 rounded-xl animate-pulse"
              style={{ animationDelay: `${i * 150}ms` }}
            />
          ))}
        </div>
      </Card>
    </motion.div>
  );
}
