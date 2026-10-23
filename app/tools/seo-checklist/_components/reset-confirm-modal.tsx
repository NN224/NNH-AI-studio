"use client";

import type React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { SeoChecklistCopy } from "./types";

interface ResetConfirmModalProps {
  open: boolean;
  copy: SeoChecklistCopy;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ResetConfirmModal({
  open,
  copy,
  onConfirm,
  onCancel,
}: ResetConfirmModalProps): React.ReactElement {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="w-full max-w-sm"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
          >
            <Card size="compact" className="p-6">
              <h4 className="text-lg font-semibold text-ui-12 mb-2">
                {copy.resetTitle}
              </h4>
              <p className="text-sm text-ui-7 mb-4">
                {copy.resetDescription}
              </p>
              <div className="flex gap-2">
                <Button
                  onClick={onConfirm}
                  className="flex-1 bg-red-500 hover:bg-red-600 text-ui-12"
                >
                  {copy.resetAll}
                </Button>
                <Button
                  onClick={onCancel}
                  variant="ghost"
                  className="flex-1 text-ui-7 hover:text-ui-12"
                >
                  {copy.cancel}
                </Button>
              </div>
            </Card>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
