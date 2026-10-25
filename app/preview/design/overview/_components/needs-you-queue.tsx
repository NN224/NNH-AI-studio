"use client";

import type React from "react";
import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PostSuggestionCard } from "./post-suggestion-card";
import { ProfileTaskCard } from "./profile-task-card";
import { ReviewDraftCard } from "./review-draft-card";
import { DONE_THIS_WEEK, REVIEW_DRAFTS } from "./sample-data";

export function NeedsYouQueue(): React.ReactElement {
  const [open, setOpen] = useState(false);
  return (
    <section aria-labelledby="needs-you" className="space-y-4">
      <h2 id="needs-you" className="text-lg font-semibold">
        Needs you today
      </h2>
      {REVIEW_DRAFTS.map((d, i) => (
        <ReviewDraftCard key={d.id} draft={d} primary={i === 0} />
      ))}
      <ProfileTaskCard />
      <PostSuggestionCard />
      <div>
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="text-muted-foreground"
        >
          <ChevronDown className={open ? "rotate-180" : ""} /> 2 more done this
          week
        </Button>
        {open ? (
          <ul className="mt-2 space-y-1.5 ps-3">
            {DONE_THIS_WEEK.map((t) => (
              <li
                key={t}
                className="flex items-center gap-2 text-xs text-muted-foreground"
              >
                <Check className="size-3.5 text-success" aria-hidden="true" />{" "}
                {t}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
