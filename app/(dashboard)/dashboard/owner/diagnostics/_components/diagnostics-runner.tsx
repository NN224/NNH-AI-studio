"use client";

import { useState } from "react";
import type React from "react";
import { Copy, Loader2, PlayCircle, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { DiagnosticSuiteResult } from "@/app/actions/owner/diagnostics";
import { logError } from "@/lib/logger";
import { cn } from "@/lib/utils";
import { copyAllErrors } from "./copy-errors";
import { DiagnosticTestRow } from "./diagnostic-test-row";
import { DiagnosticsSummary } from "./diagnostics-summary";

type DiagnosticsAction = (input: Record<string, never>) => Promise<{
  success?: boolean;
  data?: DiagnosticSuiteResult | null;
}>;

interface DiagnosticsRunnerProps {
  /** Used in toasts and in the copied error report, e.g. "AI Diagnostics". */
  suiteName: string;
  title: string;
  description: string;
  emptyText: string;
  icon: LucideIcon;
  /** Background and text colour of the header icon, e.g. "bg-purple-500/10 text-purple-500". */
  iconClassName: string;
  scoreTitle?: string;
  runAction: DiagnosticsAction;
}

/** The one owner diagnostics page: run a test suite and show its results. */
export function DiagnosticsRunner({
  suiteName,
  title,
  description,
  emptyText,
  icon: Icon,
  iconClassName,
  scoreTitle = "Test Results",
  runAction,
}: DiagnosticsRunnerProps): React.ReactElement {
  const [result, setResult] = useState<DiagnosticSuiteResult | null>(null);
  const [loading, setLoading] = useState(false);

  const runTests = async (): Promise<void> => {
    setLoading(true);
    toast.info(`Running ${suiteName.toLowerCase()}...`);

    try {
      const response = await runAction({});
      if (response.success === true && response.data) {
        setResult(response.data);
        const { summary } = response.data;
        if ((summary.failed ?? 0) > 0) {
          toast.error(`${summary.failed} test(s) failed`);
        } else if ((summary.warnings ?? 0) > 0) {
          toast.warning(`${summary.warnings} warning(s)`);
        } else {
          toast.success("All tests passed!");
        }
      }
    } catch (error) {
      logError(`[${suiteName}] Error:`, error);
      toast.error("Failed to run diagnostics");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={cn("rounded-lg p-2", iconClassName)}>
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
            <p className="text-muted-foreground">{description}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {result && result.summary.failed > 0 && (
            <Button
              onClick={() => void copyAllErrors(suiteName, result.tests)}
              variant="destructive"
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy All Errors
            </Button>
          )}
          <Button onClick={() => void runTests()} disabled={loading} size="lg">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Running...
              </>
            ) : (
              <>
                <PlayCircle className="mr-2 h-4 w-4" />
                Run All Tests
              </>
            )}
          </Button>
        </div>
      </div>

      {result && (
        <>
          <DiagnosticsSummary result={result} scoreTitle={scoreTitle} />
          <Card>
            <CardHeader>
              <CardTitle>Test Details</CardTitle>
              <CardDescription>
                {result.tests.length} tests executed
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-3">
                  {result.tests.map((test) => (
                    <DiagnosticTestRow key={test.name} test={test} />
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </>
      )}

      {!result && !loading && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Icon className="mb-4 h-16 w-16 text-muted-foreground/50" />
            <h3 className="mb-2 text-lg font-medium">No Tests Run Yet</h3>
            <p className="mb-6 max-w-md text-center text-sm text-muted-foreground">
              {emptyText}
            </p>
            <Button onClick={() => void runTests()} size="lg">
              <PlayCircle className="mr-2 h-4 w-4" />
              Run All Tests
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
