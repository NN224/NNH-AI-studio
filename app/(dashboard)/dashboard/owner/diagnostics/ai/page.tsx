"use client";

import type React from "react";
import { Bot } from "lucide-react";
import { runAIDiagnosticsAction } from "@/app/actions/owner/diagnostics";
import { DiagnosticsRunner } from "../_components/diagnostics-runner";

export default function AIDiagnosticsPage(): React.ReactElement {
  return (
    <DiagnosticsRunner
      suiteName="AI Diagnostics"
      title="AI Tests"
      description="Gemini, Claude, and embeddings diagnostics"
      emptyText={
        'Click "Run All Tests" to test Gemini text generation, embeddings, and Claude API connectivity with real API calls.'
      }
      icon={Bot}
      iconClassName="bg-purple-500/10 text-purple-500"
      runAction={runAIDiagnosticsAction}
    />
  );
}
