"use client";

import type React from "react";
import { Database } from "lucide-react";
import { runDatabaseDiagnosticsAction } from "@/app/actions/owner/diagnostics";
import { DiagnosticsRunner } from "../_components/diagnostics-runner";

export default function DatabaseDiagnosticsPage(): React.ReactElement {
  return (
    <DiagnosticsRunner
      suiteName="Database Diagnostics"
      title="Database Tests"
      description="PostgreSQL and Redis connectivity and performance"
      emptyText={
        'Click "Run All Tests" to test PostgreSQL connection and query performance, Redis PING, and SET/GET operations.'
      }
      icon={Database}
      iconClassName="bg-green-500/10 text-green-500"
      runAction={runDatabaseDiagnosticsAction}
    />
  );
}
