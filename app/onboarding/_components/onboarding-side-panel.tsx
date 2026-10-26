"use client";

import React, { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { TerminalLog } from "../types";

interface OnboardingSidePanelProps {
  logs: TerminalLog[];
  isConnected: boolean;
}

type RowStatus = "done" | "active" | "error" | "idle";

interface ActivityRow {
  text: string;
  status: RowStatus;
}

const NEXT_KEYS = [
  "panel_next_connect",
  "panel_next_read",
  "panel_next_approval",
  "panel_next_dashboard",
] as const;

const SKIPPED_TYPES: ReadonlySet<TerminalLog["type"]> = new Set([
  "command",
  "divider",
  "header",
]);

// The sync hooks still emit terminal-style lines; strip box drawing, emoji and marks here.
const DECORATION =
  /[│┌└├┐┘┤─╭╰╮╯✓✗✔✅⏳⚠🔄📍⭐📸]|\p{Extended_Pictographic}|\uFE0F/gu;

function toRows(
  logs: TerminalLog[],
  keepOnly?: TerminalLog["type"],
): ActivityRow[] {
  const rows = logs
    .filter((log) => !SKIPPED_TYPES.has(log.type))
    .filter((log) => keepOnly === undefined || log.type === keepOnly)
    .map((log) => ({
      text: log.text.replace(DECORATION, "").replace(/\s+/g, " ").trim(),
      type: log.type,
    }))
    .filter((row) => row.text !== "");
  return rows.map((row, index) => ({
    text: row.text,
    status:
      row.type === "success"
        ? "done"
        : row.type === "error"
          ? "error"
          : index === rows.length - 1
            ? "active"
            : "idle",
  }));
}

const DOT_CLASS: Record<RowStatus, string> = {
  done: "bg-success",
  active: "bg-primary animate-pulse",
  error: "bg-danger",
  idle: "bg-border",
};

export function OnboardingSidePanel({
  logs,
  isConnected,
}: OnboardingSidePanelProps): React.ReactElement {
  const t = useTranslations("onboarding");
  const listRef = useRef<HTMLUListElement>(null);
  const rows = toRows(logs, isConnected ? undefined : "error");

  useEffect(() => {
    if (listRef.current !== null) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [rows.length]);

  return (
    <aside
      className={cn(
        "flex-col gap-6 border-t border-border bg-muted/30 p-6 lg:flex lg:border-s lg:border-t-0 lg:p-16",
        isConnected ? "flex" : "hidden",
      )}
    >
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {isConnected ? t("panel_activity_title") : t("panel_next_title")}
      </p>

      {!isConnected && (
        <ol className="border-t border-border">
          {NEXT_KEYS.map((key, index) => (
            <li
              key={key}
              className="flex items-start gap-4 border-b border-border py-4"
            >
              <span className="mt-0.5 w-5 shrink-0 text-xs font-medium text-primary">
                {index + 1}
              </span>
              <span className="text-sm leading-relaxed text-foreground">
                {t(key)}
              </span>
            </li>
          ))}
        </ol>
      )}

      {rows.length > 0 && (
        <ul
          ref={listRef}
          aria-live="polite"
          className="max-h-72 overflow-y-auto border-t border-border lg:max-h-[60dvh]"
        >
          {rows.map((row, index) => (
            <li
              key={index}
              className="flex items-center gap-3 border-b border-border py-3"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-2 shrink-0 rounded-full",
                  DOT_CLASS[row.status],
                )}
              />
              <span
                className={cn(
                  "text-sm",
                  row.status === "idle"
                    ? "text-muted-foreground"
                    : "text-foreground",
                  row.status === "error" && "text-danger",
                )}
              >
                {row.text}
              </span>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
