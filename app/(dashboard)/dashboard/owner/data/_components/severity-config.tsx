import {
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  Database,
} from "lucide-react";

export const severityConfig = {
  critical: {
    icon: <AlertOctagon className="h-4 w-4" />,
    color: "bg-red-600 text-ui-12",
    textColor: "text-red-600",
  },
  high: {
    icon: <AlertTriangle className="h-4 w-4" />,
    color: "bg-brand-500 text-ui-12",
    textColor: "text-brand-500",
  },
  medium: {
    icon: <AlertCircle className="h-4 w-4" />,
    color: "bg-yellow-500 text-ui-12",
    textColor: "text-yellow-500",
  },
  low: {
    icon: <Database className="h-4 w-4" />,
    color: "bg-blue-500 text-ui-12",
    textColor: "text-blue-500",
  },
};
