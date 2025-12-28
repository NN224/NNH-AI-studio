"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  ChevronDown,
  CheckCircle2,
  AlertCircle,
  Pencil,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface InfoItem {
  label: string;
  value: string | null;
  completed: boolean;
}

interface BusinessInfoSectionProps {
  id: string;
  title: string;
  icon: React.ReactNode;
  items: InfoItem[];
  status: "complete" | "partial" | "missing";
  onEdit: () => void;
  editLabel?: string;
  expandable?: boolean;
  defaultExpanded?: boolean;
  externalLink?: string;
  children?: React.ReactNode;
}

export function BusinessInfoSection({
  id: _id,
  title,
  icon,
  items,
  status,
  onEdit,
  editLabel = "Edit",
  expandable = true,
  defaultExpanded = false,
  externalLink,
  children,
}: BusinessInfoSectionProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const completedCount = items.filter(i => i.completed).length;
  const totalCount = items.length;

  const statusConfig = {
    complete: {
      badge: "All set",
      badgeClass: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
    },
    partial: {
      badge: `${completedCount}/${totalCount}`,
      badgeClass: "bg-amber-500/10 text-amber-400 border-amber-500/20",
      icon: <AlertCircle className="h-4 w-4 text-amber-500" />,
    },
    missing: {
      badge: "Not set",
      badgeClass: "bg-red-500/10 text-red-400 border-red-500/20",
      icon: <AlertCircle className="h-4 w-4 text-red-500" />,
    },
  };

  const config = statusConfig[status];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "rounded-xl border bg-zinc-900/50 overflow-hidden",
        status === "complete" && "border-emerald-500/10",
        status === "partial" && "border-amber-500/10",
        status === "missing" && "border-red-500/10"
      )}
    >
      {/* Header */}
      <div
        className={cn(
          "flex items-center justify-between p-4",
          expandable && "cursor-pointer hover:bg-zinc-800/50 transition-colors"
        )}
        onClick={() => expandable && setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800 text-zinc-400">
            {icon}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-medium text-white">{title}</h3>
              <span className={cn(
                "px-2 py-0.5 rounded-full text-xs font-medium border",
                config.badgeClass
              )}>
                {config.badge}
              </span>
            </div>
            <p className="text-xs text-zinc-500 mt-0.5">
              {status === "complete" 
                ? "All information is complete" 
                : `${totalCount - completedCount} item${totalCount - completedCount > 1 ? 's' : ''} need${totalCount - completedCount === 1 ? 's' : ''} attention`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {externalLink && (
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                window.open(externalLink, "_blank");
              }}
              className="h-8 w-8 p-0 text-zinc-500 hover:text-white"
            >
              <ExternalLink className="h-4 w-4" />
            </Button>
          )}
          
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            className="gap-1.5 text-zinc-400 hover:text-white hover:bg-white/5"
          >
            <Pencil className="h-3.5 w-3.5" />
            {editLabel}
          </Button>

          {expandable && (
            <motion.div
              animate={{ rotate: isExpanded ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronDown className="h-5 w-5 text-zinc-500" />
            </motion.div>
          )}
        </div>
      </div>

      {/* Expandable Content */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-0">
              <div className="border-t border-white/5 pt-4">
                {children ? (
                  children
                ) : (
                  <div className="space-y-3">
                    {items.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-start gap-3"
                      >
                        {item.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-zinc-600 mt-0.5 shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-zinc-500">{item.label}</p>
                          <p className={cn(
                            "text-sm mt-0.5 truncate",
                            item.completed ? "text-white" : "text-zinc-600 italic"
                          )}>
                            {item.value || "Not set"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
