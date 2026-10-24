import { CheckCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export function NoIssuesCard(): React.ReactElement {
  return (
    <Card className="border-success-border/50 bg-success-bg/5">
      <CardContent className="flex items-center justify-center py-12">
        <div className="text-center">
          <CheckCircle className="h-12 w-12 text-success mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-success">
            Perfect Data Integrity!
          </h3>
          <p className="text-muted-foreground">
            No issues detected in your database
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
