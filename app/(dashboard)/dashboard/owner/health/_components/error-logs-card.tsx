"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AlertCircle, Info } from "lucide-react";
import { GenerateFixPromptButton } from "./generate-fix-prompt-button";

interface ErrorLog {
  id: string;
  source: "API" | "Database" | "Auth" | "Sync" | "AI";
  message: string;
  timestamp: Date;
  severity: "error" | "warning" | "info";
}

// Simulated error logs for UI demonstration
const MOCK_ERROR_LOGS: ErrorLog[] = [
  {
    id: "1",
    source: "Sync",
    message: "Failed to refresh Google OAuth token for account xyz",
    timestamp: new Date(Date.now() - 1000 * 60 * 15), // 15 mins ago
    severity: "error",
  },
  {
    id: "2",
    source: "AI",
    message: "Rate limit exceeded for Gemini API",
    timestamp: new Date(Date.now() - 1000 * 60 * 45), // 45 mins ago
    severity: "warning",
  },
  {
    id: "3",
    source: "Database",
    message: "Slow query detected: reviews aggregation took 2.3s",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
    severity: "warning",
  },
  {
    id: "4",
    source: "Auth",
    message: "Invalid session token detected and cleared",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5), // 5 hours ago
    severity: "info",
  },
  {
    id: "5",
    source: "API",
    message: "Google Business Profile API returned 503",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8), // 8 hours ago
    severity: "error",
  },
];

function SourceBadge({ source }: { source: ErrorLog["source"] }) {
  const styles: Record<ErrorLog["source"], string> = {
    API: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300",
    Database: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
    Auth: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300",
    Sync: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-300",
    AI: "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-300",
  };

  return (
    <span className={`text-xs px-2 py-1 rounded-full font-medium ${styles[source]}`}>
      {source}
    </span>
  );
}

function SeverityIcon({ severity }: { severity: ErrorLog["severity"] }) {
  if (severity === "error") {
    return <AlertCircle className="h-4 w-4 text-red-500" />;
  }
  if (severity === "warning") {
    return <AlertCircle className="h-4 w-4 text-yellow-500" />;
  }
  return <Info className="h-4 w-4 text-blue-500" />;
}

function formatTimestamp(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

  if (diffMins < 60) {
    return `${diffMins} min${diffMins !== 1 ? "s" : ""} ago`;
  }
  if (diffHours < 24) {
    return `${diffHours} hour${diffHours !== 1 ? "s" : ""} ago`;
  }
  return date.toLocaleDateString();
}

function getRelevantFile(source: ErrorLog["source"]): string {
  const fileMap: Record<ErrorLog["source"], string> = {
    API: "app/api/ routes",
    Database: "lib/db/schema.ts or related queries",
    Auth: "lib/supabase/server.ts or auth actions",
    Sync: "lib/inngest/functions.ts",
    AI: "lib/ai/adapter.ts or lib/ai/config.ts",
  };
  return fileMap[source];
}

export function ErrorLogsCard() {
  const errorCount = MOCK_ERROR_LOGS.filter((e) => e.severity === "error").length;
  const warningCount = MOCK_ERROR_LOGS.filter((e) => e.severity === "warning").length;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Logs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{MOCK_ERROR_LOGS.length}</div>
            <p className="text-xs text-muted-foreground">Last 24 hours</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Errors</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{errorCount}</div>
            <p className="text-xs text-muted-foreground">Require attention</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Warnings</CardTitle>
            <AlertCircle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{warningCount}</div>
            <p className="text-xs text-muted-foreground">Should be reviewed</p>
          </CardContent>
        </Card>
      </div>

      {/* Info Banner */}
      <Card className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
        <CardContent className="flex items-center gap-3 py-4">
          <Info className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <p className="text-sm text-blue-800 dark:text-blue-200">
            This is a simulated view. Connect to Vercel Logs API or create a
            dedicated error logging table for production use.
          </p>
        </CardContent>
      </Card>

      {/* Error Logs Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Error Logs</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[100px]">Severity</TableHead>
                <TableHead className="w-[120px]">Error Source</TableHead>
                <TableHead>Message</TableHead>
                <TableHead className="w-[120px]">Timestamp</TableHead>
                <TableHead className="w-[150px]">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_ERROR_LOGS.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <SeverityIcon severity={log.severity} />
                      <span className="text-xs capitalize">{log.severity}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <SourceBadge source={log.source} />
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {log.message}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {formatTimestamp(log.timestamp)}
                  </TableCell>
                  <TableCell>
                    <GenerateFixPromptButton
                      errorMessage={log.message}
                      context={`Source: ${log.source}, Severity: ${log.severity}, Time: ${log.timestamp.toISOString()}`}
                      relevantFile={getRelevantFile(log.source)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
