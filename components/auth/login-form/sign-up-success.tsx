"use client";

import React from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, Check } from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { type TranslateFn } from "../auth-components";

export function SignUpSuccess({ t }: { t: TranslateFn }): React.JSX.Element {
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
        {t("check_your_email")}
      </h2>
      <p className="mb-6 text-sm text-ui-7">{t("confirmation_sent")}</p>
      <Button asChild variant="ghost" size="auto">
        <Link href="/login" className="inline-flex items-center gap-1.5">
          <ArrowRight className="h-4 w-4 rotate-180 rtl:rotate-0" />
          {t("back_to_sign_in")}
        </Link>
      </Button>
    </motion.div>
  );
}
