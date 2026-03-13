"use client";

import React, { useMemo } from "react";
import { Star } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import {
  extractReviewSnippet,
  resolveTemplate,
} from "@/lib/utils/template-resolver";
import type { TemplateContent } from "@/lib/db/schema";
import type { SupportedLanguage } from "@/lib/validations/review-templates";

interface LiveMobilePreviewProps {
  businessName: string;
  content: TemplateContent;
  emptyState: string;
  headerLabel: string;
  language: SupportedLanguage;
  ownerLabel: string;
  ownerReplyLabel: string;
  rating: number;
  refreshToken: number;
  replyTimeLabel: string;
  reviewText: string;
  reviewTimeLabel: string;
  reviewerName: string;
}

function getInitials(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function LiveMobilePreview({
  businessName,
  content,
  emptyState,
  headerLabel,
  language,
  ownerLabel,
  ownerReplyLabel,
  rating,
  refreshToken,
  replyTimeLabel,
  reviewText,
  reviewTimeLabel,
  reviewerName,
}: LiveMobilePreviewProps): React.JSX.Element {
  const isRtl = language === "ar";

  const previewReply = useMemo(() => {
    const rerollToken = refreshToken;
    void rerollToken;

    const result = resolveTemplate(content, {
      language,
      variables: {
        reviewerName,
        firstName: reviewerName.split(/\s+/)[0],
        businessName,
        rating,
        stars: "⭐".repeat(rating),
        reviewSnippet: extractReviewSnippet(reviewText, 50),
      },
      fallbackLanguage: "en",
    });

    return result.success ? result.content : "";
  }, [
    businessName,
    content,
    language,
    rating,
    refreshToken,
    reviewText,
    reviewerName,
  ]);

  return (
    <div className="mx-auto w-full max-w-[380px]">
      <div className="rounded-[2rem] border border-zinc-800 bg-zinc-950 p-3 shadow-[0_28px_80px_-38px_rgba(15,23,42,0.9)]">
        <div className="mx-auto mb-3 h-6 w-28 rounded-full bg-zinc-800" />
        <div className="overflow-hidden rounded-[1.65rem] bg-[#eef2f7]">
          <div className="border-b border-zinc-200 bg-white px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 rounded-full bg-zinc-100 px-4 py-2 text-[11px] font-medium text-zinc-500">
                {headerLabel}
              </div>
              <div className="rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-semibold text-zinc-600">
                9:41
              </div>
            </div>
          </div>

          <div className="p-3">
            <div className="rounded-[1.5rem] bg-white p-4 shadow-[0_16px_40px_-28px_rgba(15,23,42,0.75)] ring-1 ring-black/5">
              <div className="flex items-start gap-3">
                <Avatar className="size-11 border border-zinc-200">
                  <AvatarFallback className="bg-amber-100 text-amber-900">
                    {getInitials(reviewerName)}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="text-sm font-semibold text-zinc-900">
                      {reviewerName}
                    </p>
                    <span className="text-[11px] text-zinc-400">
                      {reviewTimeLabel}
                    </span>
                  </div>

                  <div className="mt-1 flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star
                        key={index}
                        className={cn(
                          "h-3.5 w-3.5",
                          index < rating
                            ? "fill-amber-400 text-amber-400"
                            : "fill-zinc-200 text-zinc-200",
                        )}
                      />
                    ))}
                  </div>

                  <p className="mt-3 text-sm leading-6 text-zinc-700">
                    {reviewText}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-[1.2rem] border border-zinc-200 bg-zinc-50/90 p-4">
                <div className="flex items-start gap-3">
                  <Avatar className="size-10 border border-blue-200">
                    <AvatarFallback className="bg-blue-600 text-white">
                      {getInitials(businessName)}
                    </AvatarFallback>
                  </Avatar>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="text-sm font-semibold text-zinc-900">
                        {businessName}
                      </p>
                      <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-blue-700">
                        {ownerReplyLabel}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-500">
                      {ownerLabel} · {replyTimeLabel}
                    </p>

                    <div
                      className={cn(
                        "mt-3 rounded-2xl bg-white px-4 py-3 text-sm leading-6 text-zinc-700 shadow-sm ring-1 ring-black/5",
                        isRtl && "text-right",
                      )}
                      dir={isRtl ? "rtl" : "ltr"}
                    >
                      {previewReply.length > 0 ? (
                        previewReply
                      ) : (
                        <span className="italic text-zinc-400">
                          {emptyState}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
