"use client";

import type React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, Circle, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ChecklistItemContent } from "@/lib/tools-data/seo-checklist-items";

interface ChecklistItemProps {
  item: ChecklistItemContent;
  isChecked: boolean;
  isExpanded: boolean;
  howToTitle: string;
  howToPrefix: string;
  onToggle: () => void;
  onToggleHowTo: () => void;
}

export function ChecklistItem({
  item,
  isChecked,
  isExpanded,
  howToTitle,
  howToPrefix,
  onToggle,
  onToggleHowTo,
}: ChecklistItemProps): React.ReactElement {
  return (
    <div>
      <div className="flex items-start gap-3 px-5 py-3.5">
        <Button
          onClick={onToggle}
          variant="ghost"
          size="icon-xs"
          className="flex-shrink-0 mt-0.5"
        >
          <motion.div whileTap={{ scale: 0.85 }}>
            {isChecked ? (
              <CheckCircle2 className="size-5 text-emerald-400" />
            ) : (
              <Circle className="size-5 text-ui-5" />
            )}
          </motion.div>
        </Button>
        <div className="flex-1 min-w-0">
          <Button
            onClick={onToggle}
            variant="ghost"
            size="auto"
            className="text-left whitespace-normal"
          >
            <span
              className={`text-sm leading-relaxed ${
                isChecked
                  ? "text-ui-8 line-through decoration-ui-5"
                  : "text-ui-7"
              }`}
            >
              {item.label}
            </span>
          </Button>
        </div>
        <Button
          onClick={onToggleHowTo}
          variant="ghost"
          size="icon-xs"
          className="flex-shrink-0"
          title={howToTitle}
        >
          <Info className="w-4 h-4" />
        </Button>
      </div>
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mx-5 mb-3 p-3 bg-ui-3/30 rounded-lg">
              <p className="text-xs text-ui-7 leading-relaxed">
                <span className="text-brand-400 font-medium">
                  {howToPrefix}
                </span>{" "}
                {item.howTo}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
