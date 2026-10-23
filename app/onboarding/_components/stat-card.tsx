"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

// Enhanced Stat Card Component
interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>;
  value: number;
  label: string;
  color: "primary" | "yellow" | "blue";
  delay: number;
}

export function StatCard({
  icon: Icon,
  value,
  label,
  color,
  delay,
}: StatCardProps): React.ReactElement {
  const colorClasses = {
    primary: {
      icon: "text-primary",
      bg: "bg-primary/10",
      glow: "shadow-primary/20",
    },
    yellow: {
      icon: "text-yellow-500",
      bg: "bg-yellow-500/10",
      glow: "shadow-yellow-500/20",
    },
    blue: {
      icon: "text-blue-500",
      bg: "bg-blue-500/10",
      glow: "shadow-blue-500/20",
    },
  };

  const colors = colorClasses[color];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      whileHover={{ y: -2 }}
      className={cn(value > 0 && `shadow-lg ${colors.glow}`)}
    >
      <Card size="compact" className="p-4 text-center">
        <div
          className={cn(
            "w-8 h-8 rounded-lg mx-auto mb-2 flex items-center justify-center",
            colors.bg,
          )}
        >
          <Icon className={cn("w-4 h-4", colors.icon)} />
        </div>
        <motion.div
          key={value}
          initial={{ scale: 1.3 }}
          animate={{ scale: 1 }}
          className="text-2xl font-bold text-ui-12"
        >
          {value}
        </motion.div>
        <div className="text-xs text-ui-6 mt-0.5">{label}</div>
      </Card>
    </motion.div>
  );
}
