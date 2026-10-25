"use client";

import type React from "react";
import { useState } from "react";
import { Check, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ReviewDraft } from "./sample-data";

export function CardLabel({
  type,
  why,
}: {
  type: string;
  why: string;
}): React.ReactElement {
  return (
    <div className="space-y-1.5">
      <Badge variant="outline" className="text-muted-foreground">
        {type}
      </Badge>
      <p className="text-sm text-muted-foreground">{why}</p>
    </div>
  );
}

export function SentState({
  message,
}: {
  message: string;
}): React.ReactElement {
  return (
    <div
      role="status"
      className="flex items-center gap-2 rounded-lg bg-success-bg px-4 py-3 text-sm font-medium text-success"
    >
      <Check className="size-4" aria-hidden="true" /> {message}
    </div>
  );
}

export function ReviewDraftCard({
  draft,
  primary,
}: {
  draft: ReviewDraft;
  primary: boolean;
}): React.ReactElement {
  const [sent, setSent] = useState(false);
  return (
    <Card size="compact" className="gap-4 p-6">
      <CardLabel type="Review" why={draft.why} />
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-medium">{draft.reviewer}</span>
          <span
            className="flex gap-0.5"
            role="img"
            aria-label={`${draft.stars} out of 5 stars`}
          >
            {[1, 2, 3, 4, 5].map((i) => (
              <Star
                key={i}
                aria-hidden="true"
                className={
                  i <= draft.stars
                    ? "size-3.5 fill-current text-brand"
                    : "size-3.5 text-ui-4"
                }
              />
            ))}
          </span>
          <span className="text-muted-foreground">{draft.when}</span>
        </div>
        <p className="text-sm">{draft.text}</p>
      </div>
      {sent ? (
        <SentState message="Sent to Google" />
      ) : (
        <>
          <div className="rounded-lg bg-ui-3/40 p-4">
            <p className="mb-1 text-xs font-medium text-muted-foreground">
              Drafted reply
            </p>
            <p
              className="text-sm"
              contentEditable
              suppressContentEditableWarning
              role="textbox"
              aria-label="Drafted reply, editable"
            >
              {draft.reply}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={primary ? "default" : "outline"}
              onClick={() => setSent(true)}
            >
              Approve and send
            </Button>
            <Button variant="outline">Edit</Button>
            {primary ? <Button variant="ghost">Skip</Button> : null}
          </div>
        </>
      )}
    </Card>
  );
}
