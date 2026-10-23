"use client";

import type React from "react";
import { RefreshCw } from "lucide-react";
import { runSyncDiagnosticsAction } from "@/app/actions/owner/diagnostics";
import { DiagnosticsRunner } from "../_components/diagnostics-runner";

export default function SyncDiagnosticsPage(): React.ReactElement {
  return (
    <DiagnosticsRunner
      suiteName="Sync Diagnostics"
      title="Sync Tests"
      description="Inngest, background jobs, and storage diagnostics"
      emptyText={
        'Click "Run All Tests" to test Inngest configuration, send test events, check recent sync activity, and verify Supabase storage.'
      }
      icon={RefreshCw}
      iconClassName="bg-brand-500/10 text-brand-500"
      runAction={runSyncDiagnosticsAction}
    />
  );
}
