import {
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  Database,
} from "lucide-react";

export const severityConfig = {
  critical: {
    icon: <AlertOctagon className="h-4 w-4" />,
    textColor: "text-danger",
  },
  high: {
    icon: <AlertTriangle className="h-4 w-4" />,
    textColor: "text-danger",
  },
  medium: {
    icon: <AlertCircle className="h-4 w-4" />,
    textColor: "text-warning",
  },
  low: {
    icon: <Database className="h-4 w-4" />,
    textColor: "text-info",
  },
};
