"use client";

import React from "react";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { type TranslateFn } from "../auth-components";

export function VerifyingToken({ t }: { t: TranslateFn }): React.JSX.Element {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="text-center py-8"
    >
      <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-ui-3">
        <Loader2 className="h-8 w-8 text-ui-12 animate-spin" />
      </div>
      <h2 className="mb-2 text-xl font-bold text-ui-12">
        {t("verifying_link")}
      </h2>
      <p className="text-sm text-ui-7">{t("please_wait")}</p>
    </motion.div>
  );
}
