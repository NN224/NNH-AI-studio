import { toast } from "sonner";
import type { DiagnosticTestResult } from "@/app/actions/owner/diagnostics";
import { copyTextWithToast } from "@/lib/client/clipboard-feedback";

/** Copies one failed test, formatted to paste into an AI assistant. */
export async function copyError(test: DiagnosticTestResult): Promise<void> {
  const errorText =
    (test.error ?? "").trim() !== "" ? (test.error as string) : test.message;
  await copyTextWithToast(`## ${test.name} - FAILED\n\n${errorText}`, {
    success: "Error copied! Paste to AI to fix",
  });
}

/** Copies every failed test of a suite. */
export async function copyAllErrors(
  suiteName: string,
  tests: DiagnosticTestResult[],
): Promise<void> {
  const failedTests = tests.filter(
    (t) => t.status === "fail" && (t.error ?? "").trim() !== "",
  );
  if (failedTests.length === 0) {
    toast.info("No errors to copy");
    return;
  }

  let errorText = `# ${suiteName} - Failed Tests\n\n`;
  for (const test of failedTests) {
    errorText += `## ${test.name}\n${test.error}\n\n`;
  }
  await copyTextWithToast(errorText, {
    success: `${failedTests.length} error(s) copied! Paste to AI to fix`,
  });
}
