"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  checkSystemHealthAction,
  type SystemHealthResult,
} from "@/app/actions/owner/health-check";
import {
  Database,
  Clock,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  XCircle,
} from "lucide-react";

export function SystemHealthCard() {
  const [health, setHealth] = useState<SystemHealthResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const checkHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await checkSystemHealthAction({});
      if (result.success && result.data) {
        setHealth(result.data);
      } else {
        setError(result.error || "Failed to check system health");
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const getLatencyBadge = (latency: number) => {
    if (latency < 0) {
      return (
        <Badge className="bg-red-500 hover:bg-red-600 text-white">
          Failed
        </Badge>
      );
    }
    if (latency > 500) {
      return (
        <Badge className="bg-yellow-500 hover:bg-yellow-600 text-white">
          Slow ({latency}ms)
        </Badge>
      );
    }
    return (
      <Badge className="bg-green-500 hover:bg-green-600 text-white">
        {latency}ms
      </Badge>
    );
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">
            Checking system health...
          </span>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-6">
          <Alert variant="destructive">
            <XCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
          <Button onClick={checkHealth} variant="outline" className="mt-4">
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!health) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">
            Last checked: {new Date(health.checkedAt).toLocaleTimeString()}
          </span>
          {health.status === "ok" ? (
            <Badge className="bg-green-500 hover:bg-green-600 text-white">
              All Systems Operational
            </Badge>
          ) : (
            <Badge variant="destructive">Issues Detected</Badge>
          )}
        </div>
        <Button onClick={checkHealth} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Database Status Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Database Connection
            </CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {health.dbConnected ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                    <span className="font-medium">Connected</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-red-500" />
                    <span className="font-medium">Disconnected</span>
                  </>
                )}
              </div>
              <Badge className="bg-green-500 hover:bg-green-600 text-white">
                Operational
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Latency Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Database Latency
            </CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold">
                {health.dbLatency >= 0 ? `${health.dbLatency}ms` : "N/A"}
              </span>
              {getLatencyBadge(health.dbLatency)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Missing Environment Variables Alert */}
      {health.missingVars.length > 0 && (
        <Alert
          variant="destructive"
          className="bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800"
        >
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Missing Environment Variables</AlertTitle>
          <AlertDescription>
            <p className="mb-2">
              The following required environment variables are not configured:
            </p>
            <ul className="list-disc list-inside space-y-1">
              {health.missingVars.map((varName) => (
                <li key={varName} className="font-mono text-sm">
                  {varName}
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* All Good Message */}
      {health.status === "ok" && (
        <Alert className="bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800">
          <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
          <AlertTitle className="text-green-800 dark:text-green-200">
            System Healthy
          </AlertTitle>
          <AlertDescription className="text-green-700 dark:text-green-300">
            All systems are operational and environment variables are properly
            configured.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
