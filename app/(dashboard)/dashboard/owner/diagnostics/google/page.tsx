"use client";

import type React from "react";
import { Globe } from "lucide-react";
import { runGoogleDiagnosticsAction } from "@/app/actions/owner/diagnostics";
import { DiagnosticsRunner } from "../_components/diagnostics-runner";

export default function GoogleDiagnosticsPage(): React.ReactElement {
  return (
    <DiagnosticsRunner
      suiteName="Google Diagnostics"
      title="Google Tests"
      description="OAuth, Business Profile API, and sync diagnostics"
      emptyText={
        'Click "Run All Tests" to check Google OAuth configuration, connected accounts, token validity, and sync status.'
      }
      icon={Globe}
      iconClassName="bg-blue-500/10 text-blue-500"
      runAction={runGoogleDiagnosticsAction}
    />
  );
}
