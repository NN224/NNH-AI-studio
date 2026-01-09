"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import {
  ChevronDown,
  ChevronRight,
  Sparkles,
  Loader2,
  CheckCircle2,
} from "lucide-react";

interface ToolInvocation {
  toolCallId: string;
  toolName: string;
  state: "call" | "result" | "partial-call";
  args?: Record<string, unknown>;
  result?: unknown;
}

interface ThoughtProcessProps {
  tools: ToolInvocation[];
}

export function ThoughtProcess({ tools }: ThoughtProcessProps) {
  const t = useTranslations("agent");
  const [isOpen, setIsOpen] = useState(false);

  if (!tools || tools.length === 0) {
    return null;
  }

  const isProcessing = tools.some(
    (tool) => tool.state === "call" || tool.state === "partial-call",
  );
  const completedCount = tools.filter((tool) => tool.state === "result").length;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <Button
          variant="ghost"
          className="w-full justify-start gap-2 text-muted-foreground"
        >
          {isOpen ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
          <Sparkles className="h-4 w-4" />
          {isProcessing ? (
            <span className="animate-pulse">{t("thinking")}</span>
          ) : (
            <span>{t("processed_steps", { count: completedCount })}</span>
          )}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2 space-y-1">
        {tools.map((tool) => (
          <div
            key={tool.toolCallId}
            className="flex items-center gap-2 rounded-md bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground"
          >
            {tool.state === "call" || tool.state === "partial-call" ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3 w-3" />
            )}
            <span>{tool.toolName}</span>
          </div>
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
}
