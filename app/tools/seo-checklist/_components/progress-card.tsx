"use client";

import { useMemo } from "react";
import type React from "react";
import { motion } from "framer-motion";
import { Download, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TOTAL_ITEMS } from "./checklist-categories";
import type { SeoChecklistCopy } from "./types";

interface ProgressCardProps {
  copy: SeoChecklistCopy;
  checkedCount: number;
  overallProgress: number;
  onExportPdf: () => void;
  onResetClick: () => void;
}

export function ProgressCard({
  copy,
  checkedCount,
  overallProgress,
  onExportPdf,
  onResetClick,
}: ProgressCardProps): React.ReactElement {
  const progressColor = useMemo(() => {
    if (overallProgress >= 66) return "bg-emerald-500";
    if (overallProgress >= 33) return "bg-yellow-500";
    return "bg-red-500";
  }, [overallProgress]);

  const progressTextColor = useMemo(() => {
    if (overallProgress >= 66) return "text-emerald-400";
    if (overallProgress >= 33) return "text-yellow-400";
    return "text-red-400";
  }, [overallProgress]);

  return (
    <Card size="compact" className="mb-8 p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-ui-12">
          {copy.overallProgress}
        </span>
        <span className={`text-sm font-bold ${progressTextColor}`}>
          {checkedCount} / {TOTAL_ITEMS} ({overallProgress}%)
        </span>
      </div>
      <div className="w-full h-3 bg-ui-3 rounded-full overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${progressColor}`}
          initial={{ width: 0 }}
          animate={{ width: `${overallProgress}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>
      <div className="flex items-center justify-between mt-3">
        <div className="flex gap-2">
          <Button
            onClick={onExportPdf}
            variant="outline"
            size="sm"
            className="border-ui-4 text-ui-8 hover:border-brand-500/40 text-xs h-8"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" />
            {copy.exportPdf}
          </Button>
          <Button
            onClick={onResetClick}
            variant="ghost"
            size="sm"
            className="text-ui-6 hover:text-red-400 text-xs h-8"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            {copy.reset}
          </Button>
        </div>
      </div>
    </Card>
  );
}
