import {
  AlertCircle,
  Database,
  FileQuestion,
  RefreshCw,
  Trash2,
  Zap,
} from "lucide-react";

export const categoryConfig = {
  orphaned: {
    icon: <Trash2 className="h-4 w-4" />,
    label: "Orphaned",
    description: "Records linked to deleted parents",
  },
  missing: {
    icon: <FileQuestion className="h-4 w-4" />,
    label: "Missing",
    description: "Required data not present",
  },
  invalid: {
    icon: <AlertCircle className="h-4 w-4" />,
    label: "Invalid",
    description: "Data that doesn't meet requirements",
  },
  stale: {
    icon: <RefreshCw className="h-4 w-4" />,
    label: "Stale",
    description: "Data that hasn't been updated recently",
  },
  duplicate: {
    icon: <Database className="h-4 w-4" />,
    label: "Duplicate",
    description: "Redundant data entries",
  },
  sync: {
    icon: <Zap className="h-4 w-4" />,
    label: "Sync",
    description: "Synchronization issues",
  },
};
