"use client";

import React, { useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { TerminalLog } from "../types";

interface TerminalDisplayProps {
  logs: TerminalLog[];
  className?: string;
}

// Desktop Terminal
export function TerminalDisplay({
  logs,
  className,
}: TerminalDisplayProps): React.ReactElement {
  const terminalRef = useRef<HTMLDivElement>(null);

  // Auto-scroll terminal
  useEffect(() => {
    if (terminalRef.current !== null) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div
      className={cn(
        "hidden lg:flex w-1/2 h-screen max-h-screen bg-ui-2 border-l border-ui-3 flex-col overflow-hidden",
        className,
      )}
    >
      {/* Terminal Header */}
      <div className="flex items-center gap-2 px-4 py-3 bg-ui-2 border-b border-ui-3">
        <span className="text-xs text-ui-6 font-mono ml-2">
          nnh-ai-studio — bash
        </span>
      </div>

      {/* Terminal Body */}
      <div
        ref={terminalRef}
        className="flex-1 min-h-0 p-4 overflow-y-auto font-mono text-sm scroll-smooth"
      >
        {logs.map((log, idx) => (
          <TerminalLine key={idx} log={log} />
        ))}

        {/* Blinking cursor */}
        <div className="flex items-center mt-1">
          <span className="text-ui-12">$ </span>
          <motion.span
            animate={{ opacity: [1, 0] }}
            transition={{
              duration: 0.8,
              repeat: Infinity,
              repeatType: "reverse",
            }}
            className="w-2 h-5 bg-ui-12 ml-0.5"
          />
        </div>
      </div>
    </div>
  );
}

// Mobile Terminal (compact version)
export function MobileTerminalDisplay({
  logs,
}: TerminalDisplayProps): React.ReactElement {
  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 h-48 bg-ui-2 border-t border-ui-3">
      <div className="flex items-center gap-2 px-4 py-2 bg-ui-2 border-b border-ui-3">
        <span className="text-2xs text-ui-6 font-mono ml-2">terminal</span>
      </div>
      <div className="p-3 overflow-y-auto h-[calc(100%-32px)] font-mono text-xs">
        {logs.slice(-8).map((log, idx) => (
          <TerminalLine key={idx} log={log} size="sm" />
        ))}
      </div>
    </div>
  );
}

// Individual terminal line
interface TerminalLineProps {
  log: TerminalLog;
  size?: "sm" | "md";
}

function TerminalLine({
  log,
  size = "md",
}: TerminalLineProps): React.ReactElement {
  return (
    <div
      className={cn(
        "leading-relaxed whitespace-pre",
        log.type === "command" &&
          (size === "sm" ? "text-ui-12" : "text-ui-12 font-semibold"),
        log.type === "success" && "text-success",
        log.type === "error" && "text-danger",
        log.type === "result" && "text-ui-7",
        log.type === "info" && "text-ui-6",
        log.type === "header" && "text-ui-12 font-semibold",
        log.type === "divider" && "text-ui-4",
        log.type === "stats" &&
          (size === "sm" ? "text-ui-8" : "text-ui-8 font-medium"),
      )}
    >
      {log.text}
    </div>
  );
}
