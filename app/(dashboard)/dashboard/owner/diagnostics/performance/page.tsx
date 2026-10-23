"use client";

import type React from "react";
import { Activity } from "lucide-react";
import { runSyncPerformanceDiagnosticsAction } from "@/app/actions/owner/diagnostics";
import { DiagnosticsRunner } from "../_components/diagnostics-runner";

export default function SyncPerformancePage(): React.ReactElement {
  return (
    <DiagnosticsRunner
      suiteName="Sync Performance"
      title="Sync Performance"
      description="Sync rates, stale data, and embedding coverage"
      emptyText={
        'Click "Run All Tests" to check sync rates, stale locations, embedding coverage, and active sync jobs.'
      }
      icon={Activity}
      iconClassName="bg-blue-500/10 text-blue-500"
      scoreTitle="Sync Health Score"
      runAction={runSyncPerformanceDiagnosticsAction}
    />
  );
}
