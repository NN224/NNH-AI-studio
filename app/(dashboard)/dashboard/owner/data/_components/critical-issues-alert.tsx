import { AlertOctagon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface CriticalIssuesAlertProps {
  count: number;
}

export function CriticalIssuesAlert({
  count,
}: CriticalIssuesAlertProps): React.ReactElement {
  return (
    <Alert variant="destructive">
      <AlertOctagon className="h-4 w-4" />
      <AlertTitle>Critical Issues Detected</AlertTitle>
      <AlertDescription>
        {count}{" "}
        critical issues require immediate attention. These may affect system
        functionality.
      </AlertDescription>
    </Alert>
  );
}
