"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import {
  Phone,
  Globe,
  Clock,
  FileText,
  Share2,
  ImageIcon,
  ChevronRight,
  Plus,
} from "lucide-react";

interface _MissingItem {
  id: string;
  field: string;
  weight: number;
  icon: React.ReactNode;
  action: string;
}

interface MissingInfoGridProps {
  missingFields: string[];
  onAction: (targetId: string) => void;
}

// Map field names to their icons and action keys (for translation)
const fieldConfig: Record<
  string,
  { icon: React.ReactNode; actionKey: string; id: string }
> = {
  "Phone Number": {
    icon: <Phone className="h-4 w-4" />,
    actionKey: "action_add_phone",
    id: "contact",
  },
  "Website URL": {
    icon: <Globe className="h-4 w-4" />,
    actionKey: "action_add_website",
    id: "contact",
  },
  "Business Hours": {
    icon: <Clock className="h-4 w-4" />,
    actionKey: "action_set_hours",
    id: "hours",
  },
  Description: {
    icon: <FileText className="h-4 w-4" />,
    actionKey: "action_add_description",
    id: "description",
  },
  "Description (too short)": {
    icon: <FileText className="h-4 w-4" />,
    actionKey: "action_expand_description",
    id: "description",
  },
  Logo: {
    icon: <ImageIcon className="h-4 w-4" />,
    actionKey: "action_upload_logo",
    id: "media",
  },
  "Cover Photo": {
    icon: <ImageIcon className="h-4 w-4" />,
    actionKey: "action_upload_cover",
    id: "media",
  },
  "Social Profiles": {
    icon: <Share2 className="h-4 w-4" />,
    actionKey: "action_add_social",
    id: "social",
  },
};

// Field weights for points display
const fieldWeights: Record<string, number> = {
  "Phone Number": 10,
  "Website URL": 8,
  "Business Hours": 10,
  Description: 8,
  "Description (too short)": 4,
  Logo: 15,
  "Cover Photo": 15,
  "Business Name": 10,
  Category: 12,
  Address: 12,
};

export function MissingInfoGrid({
  missingFields,
  onAction,
}: MissingInfoGridProps) {
  const t = useTranslations("businessInfo");

  if (missingFields.length === 0) return null;

  // Filter to only actionable fields
  const actionableFields = missingFields.filter((field) => fieldConfig[field]);

  if (actionableFields.length === 0) return null;

  const totalPotentialPoints = actionableFields.reduce(
    (sum, field) => sum + (fieldWeights[field] || 5),
    0,
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
            <Plus className="h-5 w-5 text-amber-400" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white">
              {t("missing_info_title")}
            </h3>
            <p className="text-xs text-zinc-500">
              {t("missing_info_subtitle", {
                count: actionableFields.length,
                points: totalPotentialPoints,
              })}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {actionableFields.map((field, index) => {
          const config = fieldConfig[field];
          const weight = fieldWeights[field] || 5;

          return (
            <motion.button
              key={field}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => onAction(config.id)}
              className={cn(
                "group relative flex flex-col items-start gap-2 rounded-xl p-4",
                "bg-zinc-900/80 border border-white/5",
                "hover:border-amber-500/30 hover:bg-zinc-900",
                "transition-all duration-200",
              )}
            >
              {/* Points Badge */}
              <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-500/10 text-amber-400">
                +{weight}
              </span>

              {/* Icon */}
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800 text-zinc-400 group-hover:bg-amber-500/10 group-hover:text-amber-400 transition-colors">
                {config.icon}
              </div>

              {/* Field Name */}
              <span className="text-sm font-medium text-zinc-300 group-hover:text-white transition-colors">
                {t(config.actionKey)}
              </span>

              {/* Arrow indicator */}
              <ChevronRight className="absolute bottom-3 right-3 h-4 w-4 text-zinc-600 group-hover:text-amber-400 transition-colors" />
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
}
