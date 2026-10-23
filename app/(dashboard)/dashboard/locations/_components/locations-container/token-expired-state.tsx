"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import Link from "next/link";

export function TokenExpiredState(): React.JSX.Element {
  const t = useTranslations("locations");

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <EmptyState
        icon={AlertCircle}
        bordered
        title={t("connection_expired")}
        description={t("connection_expired_desc")}
        actions={
          <Button asChild size="lg">
            <Link href="/dashboard/settings?tab=connected">
              {t("reconnect_google")}
            </Link>
          </Button>
        }
      />
    </motion.div>
  );
}
