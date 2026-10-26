"use client";

import React from "react";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";

interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>;
  value: number;
  label: string;
  delay: number;
}

export function StatCard({
  icon: Icon,
  value,
  label,
  delay,
}: StatCardProps): React.ReactElement {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
    >
      <Card size="compact" className="text-center">
        <div className="mx-auto mb-2 flex size-8 items-center justify-center rounded-lg border border-border bg-muted">
          <Icon className="size-4 text-foreground" />
        </div>
        <div className="text-2xl font-semibold text-foreground">{value}</div>
        <div className="mt-0.5 text-xs text-muted-foreground">{label}</div>
      </Card>
    </motion.div>
  );
}
