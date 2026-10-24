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
      iconClassName="bg-info-bg/10 text-info"
      scoreTitle="Sync Health Score"
      runAction={runSyncPerformanceDiagnosticsAction}
    />
  );
}
