"use client";

import type React from "react";
import { HardDrive } from "lucide-react";
import { runEnhancedDiagnosticsAction } from "@/app/actions/owner/diagnostics";
import { DiagnosticsRunner } from "../_components/diagnostics-runner";

export default function EnhancedDiagnosticsPage(): React.ReactElement {
  return (
    <DiagnosticsRunner
      suiteName="Enhanced Diagnostics"
      title="Enhanced Diagnostics"
      description="Redis, duplicates, KB health, and database size"
      emptyText={
        'Click "Run All Tests" to check Redis memory, duplicate detection, Knowledge Base health, Brand DNA completeness, and database size.'
      }
      icon={HardDrive}
      iconClassName="bg-cyan-500/10 text-cyan-500"
      scoreTitle="Data Quality Score"
      runAction={runEnhancedDiagnosticsAction}
    />
  );
}
