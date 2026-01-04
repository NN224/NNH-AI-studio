/**
 * INTEGRATION EXAMPLE - AI Co-Pilot Sidebar
 * 
 * This file demonstrates how to integrate the Context-Aware AI Co-Pilot
 * into your pages. Copy and adapt this pattern for your specific pages.
 */

"use client";

import { ContextProvider } from "@/components/agent/context-provider";
import { useAgentStore } from "@/lib/store/agent-store";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";

// ============================================================================
// EXAMPLE 1: Reviews Page Integration
// ============================================================================

interface Review {
  id: string;
  reviewerName: string;
  starRating: number;
  comment: string | null;
  isReplied: boolean;
  reviewDate: Date;
}

export function ReviewsPageExample({ reviews }: { reviews: Review[] }) {
  const { open } = useAgentStore();

  return (
    <ContextProvider
      context={{
        pageType: "reviews",
        data: {
          reviews: reviews.map((r) => ({
            id: r.id,
            reviewerName: r.reviewerName,
            starRating: r.starRating,
            comment: r.comment,
            isReplied: r.isReplied,
            reviewDate: r.reviewDate,
          })),
          filters: {
            starRating: undefined,
            isReplied: false, // Show only unanswered reviews
          },
        },
        suggestedActions: [
          "Reply to negative reviews",
          "Analyze sentiment trends",
          "Draft professional responses",
        ],
      }}
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Reviews</h1>
          
          {/* Optional: Add a button to open AI sidebar */}
          <Button
            onClick={open}
            className="bg-gradient-to-br from-[#FF8C00] to-[#FF6B00]"
          >
            <Sparkles className="mr-2 size-4" />
            Ask AI for Help
          </Button>
        </div>

        {/* Your existing reviews content */}
        <div className="grid gap-4">
          {reviews.map((review) => (
            <div key={review.id} className="p-4 border rounded-lg">
              <p className="font-semibold">{review.reviewerName}</p>
              <p className="text-sm text-muted-foreground">{review.comment}</p>
            </div>
          ))}
        </div>
      </div>
    </ContextProvider>
  );
}

// ============================================================================
// EXAMPLE 2: Rankings Page Integration
// ============================================================================

interface Keyword {
  keyword: string;
  currentRank: number | null;
  previousRank: number | null;
  trend: "up" | "down" | "stable" | "new";
}

export function RankingsPageExample({
  keywords,
  locationName,
}: {
  keywords: Keyword[];
  locationName: string;
}) {
  return (
    <ContextProvider
      context={{
        pageType: "rankings",
        data: {
          keywords: keywords.map((k) => ({
            keyword: k.keyword,
            currentRank: k.currentRank,
            previousRank: k.previousRank,
            trend: k.trend,
          })),
          locationName,
        },
        suggestedActions: [
          "Analyze keyword performance",
          "Suggest optimization strategies",
          "Recommend new keywords to target",
        ],
      }}
    >
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">SEO Rankings - {locationName}</h1>

        {/* Your existing rankings content */}
        <div className="grid gap-4">
          {keywords.map((keyword, idx) => (
            <div key={idx} className="p-4 border rounded-lg">
              <p className="font-semibold">{keyword.keyword}</p>
              <p className="text-sm">Rank: {keyword.currentRank || "N/A"}</p>
            </div>
          ))}
        </div>
      </div>
    </ContextProvider>
  );
}

// ============================================================================
// EXAMPLE 3: Programmatic Context Updates
// ============================================================================

export function DynamicContextExample() {
  const { setContext, open } = useAgentStore();

  const handleFilterChange = (filter: "all" | "negative" | "unanswered") => {
    // Update context when user changes filters
    setContext({
      pageType: "reviews",
      data: {
        reviews: [], // Fetch filtered reviews
        filters: {
          starRating: filter === "negative" ? 3 : undefined,
          isReplied: filter === "unanswered" ? false : undefined,
        },
      },
      suggestedActions:
        filter === "negative"
          ? ["Draft empathetic responses", "Analyze negative feedback patterns"]
          : ["Reply to all unanswered reviews", "Analyze overall sentiment"],
    });
  };

  return (
    <div>
      <Button onClick={() => handleFilterChange("negative")}>
        Show Negative Reviews
      </Button>
      <Button onClick={() => handleFilterChange("unanswered")}>
        Show Unanswered Reviews
      </Button>
    </div>
  );
}

