import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type {
  DataIntegrityIssue,
  DataIntegrityResult,
} from "@/app/actions/owner/owner-health";
import { categoryConfig } from "./category-config";
import { IssueCard } from "./issue-card";

interface IssuesTabsProps {
  result: DataIntegrityResult;
  grouped: Record<string, DataIntegrityIssue[]>;
  fixing: string | null;
  onFix: (action: string) => Promise<void>;
}

export function IssuesTabs({
  result,
  grouped,
  fixing,
  onFix,
}: IssuesTabsProps): React.ReactElement {
  return (
    <Tabs defaultValue="all" className="space-y-4">
      <TabsList className="flex-wrap h-auto gap-1">
        <TabsTrigger value="all" className="gap-1">
          All ({result.issues.length})
        </TabsTrigger>
        {Object.entries(grouped).map(([category, issues]) => (
          <TabsTrigger key={category} value={category} className="gap-1">
            {categoryConfig[category as keyof typeof categoryConfig]?.icon}
            {categoryConfig[category as keyof typeof categoryConfig]?.label ||
              category}
            ({issues.length})
          </TabsTrigger>
        ))}
      </TabsList>

      <TabsContent value="all">
        <Card>
          <CardHeader>
            <CardTitle>All Issues</CardTitle>
            <CardDescription>
              {result.totalIssues} total items across {result.issues.length}{" "}
              issue types
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[500px]">
              <div className="space-y-3">
                {result.issues
                  .sort((a, b) => {
                    const order = {
                      critical: 0,
                      high: 1,
                      medium: 2,
                      low: 3,
                    };
                    return order[a.severity] - order[b.severity];
                  })
                  .map((issue) => (
                    <IssueCard
                      key={issue.id}
                      issue={issue}
                      onFix={onFix}
                      fixing={fixing}
                    />
                  ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </TabsContent>

      {Object.entries(grouped).map(([category, issues]) => (
        <TabsContent key={category} value={category}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {categoryConfig[category as keyof typeof categoryConfig]?.icon}
                {categoryConfig[category as keyof typeof categoryConfig]
                  ?.label || category}
              </CardTitle>
              <CardDescription>
                {
                  categoryConfig[category as keyof typeof categoryConfig]
                    ?.description
                }
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[500px]">
                <div className="space-y-3">
                  {issues
                    .sort((a, b) => {
                      const order = {
                        critical: 0,
                        high: 1,
                        medium: 2,
                        low: 3,
                      };
                      return order[a.severity] - order[b.severity];
                    })
                    .map((issue) => (
                      <IssueCard
                        key={issue.id}
                        issue={issue}
                        onFix={onFix}
                        fixing={fixing}
                      />
                    ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      ))}
    </Tabs>
  );
}
