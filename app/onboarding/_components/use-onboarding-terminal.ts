"use client";

import type { Dispatch, SetStateAction } from "react";
import { useState, useEffect, useRef, useCallback } from "react";
import { useTranslations } from "next-intl";
import type { TerminalLog } from "../types";

interface UseOnboardingTerminalResult {
  terminalLogs: TerminalLog[];
  addLog: (text: string, type?: TerminalLog["type"]) => void;
  setTerminalLogs: Dispatch<SetStateAction<TerminalLog[]>>;
}

export function useOnboardingTerminal(): UseOnboardingTerminalResult {
  const t = useTranslations("onboarding");
  const [terminalLogs, setTerminalLogs] = useState<TerminalLog[]>([]);
  const terminalInitializedRef = useRef(false);

  // Initialize terminal logs with translations
  useEffect(() => {
    if (terminalInitializedRef.current) return;
    terminalInitializedRef.current = true;
    setTerminalLogs([
      {
        text: "╭─────────────────────────────────────────────────────╮",
        type: "header",
      },
      {
        text: "│  🚀 NNH AI Studio v1.1.0                            │",
        type: "header",
      },
      { text: `│  ${t("terminal_tagline").padEnd(46)}│`, type: "header" },
      {
        text: "╰─────────────────────────────────────────────────────╯",
        type: "header",
      },
      { text: "", type: "info" },
      { text: `⏳ ${t("terminal_waiting")}`, type: "info" },
    ]);
  }, [t]);

  // Add log to terminal
  const addLog = useCallback(
    (text: string, type: TerminalLog["type"] = "info"): void => {
      setTerminalLogs((prev) => [...prev, { text, type }]);
    },
    [],
  );

  return { terminalLogs, addLog, setTerminalLogs };
}
