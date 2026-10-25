"use client";

import React from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Lock, ArrowRight } from "lucide-react";
import Link from "next/link";
import { type TranslateFn } from "../auth-components";

export function VerificationErrorState({
  error,
  t,
}: {
  error: string;
  t: TranslateFn;
}): React.JSX.Element {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className="text-center py-8"
    >
      <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-danger-bg/10">
        <Lock className="h-8 w-8 text-danger" />
      </div>
      <h2 className="mb-2 text-xl font-bold text-ui-12">{t("reset_failed")}</h2>
      <p className="mb-6 text-sm text-ui-7">{error}</p>
      <Button asChild variant="ghost" size="auto">
        <Link
          href="/forgot-password"
          className="inline-flex items-center gap-1.5"
        >
          {t("request_new_link")}
          <ArrowRight className="h-4 w-4 rtl:rotate-180" />
        </Link>
      </Button>
    </motion.div>
  );
}
