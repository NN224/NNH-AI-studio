"use client";

import { Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { DataIntegrityIssue } from "@/app/actions/owner/owner-health";
import { severityConfig } from "./severity-config";
import { categoryConfig } from "./category-config";

export function IssueCard({
  issue,
  onFix,
  fixing,
}: {
  issue: DataIntegrityIssue;
  onFix: (action: string) => Promise<void>;
  fixing: string | null;
}): React.ReactElement {
  const severity = severityConfig[issue.severity];
  const category =
    categoryConfig[issue.category as keyof typeof categoryConfig];

  return (
    <Card size="compact" interactive>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <Badge className={severity.color}>
              {severity.icon}
              <span className="ml-1">{issue.severity}</span>
            </Badge>
            <span className="text-xs text-muted-foreground">
              {(category?.label ?? "").trim() !== ""
                ? category?.label
                : issue.category}
            </span>
            <Badge variant="outline" className="text-xs">
              {issue.count} items
            </Badge>
          </div>

          <h4 className="font-medium text-sm mb-1">{issue.name}</h4>
          <p className="text-xs text-muted-foreground">{issue.description}</p>
        </div>

        {(issue.fixable ?? false) === true &&
          (issue.fixAction ?? "").trim() !== "" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void onFix(issue.fixAction!)}
              isLoading={fixing === issue.fixAction}
              loadingText="Fixing..."
              className="shrink-0"
            >
              <Wrench className="h-4 w-4 mr-1" />
              Fix
            </Button>
          )}
      </div>
    </Card>
  );
}
