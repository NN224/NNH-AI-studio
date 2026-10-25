"use client";

import type React from "react";
import { useState } from "react";
import { Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardLabel, SentState } from "./review-draft-card";
import { POST_DRAFT } from "./sample-data";

export function PostSuggestionCard(): React.ReactElement {
  const [published, setPublished] = useState(false);
  return (
    <Card size="compact" className="gap-4 p-6">
      <CardLabel type="Post" why={POST_DRAFT.why} />
      {published ? (
        <SentState message="Published to Google" />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_200px]">
            <p className="rounded-lg bg-ui-3/40 p-4 text-sm">
              {POST_DRAFT.text}
            </p>
            <div
              className="grid aspect-[4/3] place-items-center rounded-lg bg-ui-3 text-muted-foreground"
              role="img"
              aria-label="Image placeholder"
            >
              <ImageIcon className="size-8" aria-hidden="true" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setPublished(true)}>
              Approve and publish
            </Button>
            <Button variant="ghost">Regenerate</Button>
          </div>
        </>
      )}
    </Card>
  );
}
