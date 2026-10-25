"use client";

import React from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Check, ArrowRight } from "lucide-react";
import Link from "next/link";
import { type TranslateFn } from "../auth-components";

export function PasswordResetSuccess({
  t,
}: {
  t: TranslateFn;
}): React.JSX.Element {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className="text-center py-8"
    >
      <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-success-bg/10">
        <Check className="h-8 w-8 text-success" />
      </div>
      <h2 className="mb-2 text-xl font-bold text-ui-12">
        {t("password_updated")}
      </h2>
      <p className="mb-6 text-sm text-ui-7">{t("password_reset_success")}</p>
      <Button asChild variant="ghost" size="auto">
        <Link href="/login" className="inline-flex items-center gap-1.5">
          {t("sign_in_now")}
          <ArrowRight className="h-4 w-4 rtl:rotate-180" />
        </Link>
      </Button>
    </motion.div>
  );
}
