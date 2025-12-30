"use client";

import { useState, useCallback, createContext, useContext } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RefreshCw, Shield } from "lucide-react";
import { SystemHealthCard } from "./system-health-card";
import { IntegrationsCard } from "./integrations-card";
import { DataIntegrityCard } from "./data-integrity-card";
import { ErrorLogsCard } from "./error-logs-card";
import { CodeQualityCard } from "./code-quality-card";
import { AdvancedCodeAuditCard } from "./advanced-code-audit-card";

// Context for refresh functionality
interface RefreshContextType {
  refreshKey: number;
  triggerRefresh: () => void;
}

const RefreshContext = createContext<RefreshContextType>({
  refreshKey: 0,
  triggerRefresh: () => {},
});

export function useRefresh() {
  return useContext(RefreshContext);
}

export function HealthDashboardClient() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const triggerRefresh = useCallback(() => {
    setIsRefreshing(true);
    setRefreshKey((prev) => prev + 1);
    // Reset refreshing state after a short delay
    setTimeout(() => setIsRefreshing(false), 1000);
  }, []);

  return (
    <RefreshContext.Provider value={{ refreshKey, triggerRefresh }}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">System Health</h1>
            <p className="text-muted-foreground">
              Monitor system health, integrations, code quality, and error logs
            </p>
          </div>
          <Button
            onClick={triggerRefresh}
            variant="outline"
            disabled={isRefreshing}
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`}
            />
            {isRefreshing ? "Refreshing..." : "Refresh All"}
          </Button>
        </div>

        <Tabs defaultValue="system-health" className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="system-health">System</TabsTrigger>
            <TabsTrigger value="integrations">Integrations</TabsTrigger>
            <TabsTrigger value="data-integrity">Data</TabsTrigger>
            <TabsTrigger value="code-audit" className="gap-1">
              <Shield className="h-3 w-3" />
              Code Audit
            </TabsTrigger>
            <TabsTrigger value="code-quality">ESLint</TabsTrigger>
            <TabsTrigger value="error-logs">Errors</TabsTrigger>
          </TabsList>

          <TabsContent value="system-health" className="mt-6">
            <SystemHealthCard key={`system-${refreshKey}`} />
          </TabsContent>

          <TabsContent value="integrations" className="mt-6">
            <IntegrationsCard key={`integrations-${refreshKey}`} />
          </TabsContent>

          <TabsContent value="data-integrity" className="mt-6">
            <DataIntegrityCard key={`data-${refreshKey}`} />
          </TabsContent>

          <TabsContent value="code-audit" className="mt-6">
            <AdvancedCodeAuditCard key={`audit-${refreshKey}`} />
          </TabsContent>

          <TabsContent value="code-quality" className="mt-6">
            <CodeQualityCard key={`code-${refreshKey}`} />
          </TabsContent>

          <TabsContent value="error-logs" className="mt-6">
            <ErrorLogsCard key={`errors-${refreshKey}`} />
          </TabsContent>
        </Tabs>
      </div>
    </RefreshContext.Provider>
  );
}
