"use client";

import { useTranslations } from "next-intl";
import { AlertTriangle, Loader2, Send } from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import type { AssistantQuotas } from "./starter-cost";

interface ChatComposerProps {
  input: string;
  setInput: (value: string) => void;
  onSend: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  isLoading: boolean;
  isInputDisabled: boolean;
  /** An approval card is waiting: it takes the orange, the send button goes quiet. */
  approvalPending: boolean;
  isGoogleConnected: boolean;
  /** Infinity when the plan has no monthly limit. */
  chatLimit: number;
  remaining: number;
  quotaExhausted: boolean;
  quotas: AssistantQuotas;
}

/**
 * The message box pinned under the conversation: Google-disconnected notice,
 * the growing textarea with its send button, and the monthly quota line.
 */
export function ChatComposer({
  input,
  setInput,
  onSend,
  onKeyDown,
  textareaRef,
  isLoading,
  isInputDisabled,
  approvalPending,
  isGoogleConnected,
  chatLimit,
  remaining,
  quotaExhausted,
  quotas,
}: ChatComposerProps): React.JSX.Element {
  const tOverview = useTranslations("overview_page");
  const tAgent = useTranslations("agent");
  const canSend = input.trim() !== "" && !isInputDisabled;

  return (
    <div className="shrink-0 border-t border-border">
      <div className="mx-auto w-full max-w-3xl space-y-2 px-4 py-3">
        {!isGoogleConnected && (
          <Card
            size="compact"
            role="alert"
            className="flex-row items-center justify-between gap-3 p-3 text-xs sm:text-sm"
          >
            <div className="flex min-w-0 items-center gap-2">
              <AlertTriangle className="size-4 shrink-0 text-warning" />
              <span dir="auto" className="truncate">
                {tAgent("google_disconnected_banner")}
              </span>
            </div>
            <Button variant="outline" size="xs" asChild className="shrink-0">
              <Link href="/dashboard/settings?tab=connected">
                {tAgent("reconnect_google")}
              </Link>
            </Button>
          </Card>
        )}

        <Card size="compact" className="flex-row items-end gap-2 px-3 py-2">
          <Textarea
            ref={textareaRef}
            dir="auto"
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={tOverview("chat_placeholder")}
            className="max-h-[200px] min-h-10 resize-none border-0 bg-transparent px-1 py-2 text-md leading-6 shadow-none focus-visible:ring-0"
            disabled={isInputDisabled}
            aria-label={tOverview("chat_placeholder")}
          />
          {/* The orange belongs to the send button only while it can send. */}
          <Button
            type="button"
            size="icon"
            variant={canSend && !approvalPending ? "default" : "ghost"}
            onClick={onSend}
            disabled={!canSend}
            className="mb-0.5"
            aria-label={
              isLoading
                ? tOverview("sending_message")
                : tOverview("send_message")
            }
          >
            {isLoading ? (
              <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
            ) : (
              <Send className="size-4 rtl:-scale-x-100" />
            )}
          </Button>
        </Card>

        {Number.isFinite(chatLimit) && (
          <p
            dir="auto"
            className="px-1 text-xs text-muted-foreground tabular-nums"
          >
            {quotaExhausted ? (
              <>
                {tAgent("quota_used_limit", { limit: chatLimit })}{" "}
                <Link
                  href="/pricing"
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  {tAgent("upgrade_for_unlimited")}
                </Link>
              </>
            ) : (
              [
                tAgent("quota_remaining_messages", {
                  remaining,
                  limit: chatLimit,
                }),
                quotas.replies !== null &&
                  tAgent("quota_remaining_replies", { ...quotas.replies }),
                quotas.posts !== null &&
                  tAgent("quota_remaining_posts", { ...quotas.posts }),
              ]
                .filter(Boolean)
                .join(" · ")
            )}
          </p>
        )}

        <p dir="auto" className="px-1 text-xs text-muted-foreground">
          {tAgent("trust_line")}
        </p>
      </div>
    </div>
  );
}
