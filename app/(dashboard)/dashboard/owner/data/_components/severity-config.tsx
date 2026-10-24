import {
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  Database,
} from "lucide-react";

export const severityConfig = {
  critical: {
    icon: <AlertOctagon className="h-4 w-4" />,
    color: "bg-danger-bg text-ui-12",
    textColor: "text-danger",
  },
  high: {
    icon: <AlertTriangle className="h-4 w-4" />,
    color: "bg-brand-500 text-primary-foreground",
    textColor: "text-brand-500",
  },
  medium: {
    icon: <AlertCircle className="h-4 w-4" />,
    color: "bg-warning-bg text-ui-12",
    textColor: "text-warning",
  },
  low: {
    icon: <Database className="h-4 w-4" />,
    color: "bg-info-bg text-ui-12",
    textColor: "text-info",
  },
};
