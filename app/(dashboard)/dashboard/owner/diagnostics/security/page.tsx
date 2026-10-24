"use client";

import type React from "react";
import { Shield } from "lucide-react";
import { runSecurityDiagnosticsAction } from "@/app/actions/owner/diagnostics";
import { DiagnosticsRunner } from "../_components/diagnostics-runner";

export default function SecurityDiagnosticsPage(): React.ReactElement {
  return (
    <DiagnosticsRunner
      suiteName="Security Diagnostics"
      title="Security Tests"
      description="RLS policies, auth configuration, and rate limiting"
      emptyText={
        'Click "Run All Tests" to check RLS policies, auth configuration, rate limiting, and other security settings.'
      }
      icon={Shield}
      iconClassName="bg-danger-bg/10 text-danger"
      scoreTitle="Security Score"
      runAction={runSecurityDiagnosticsAction}
    />
  );
}
