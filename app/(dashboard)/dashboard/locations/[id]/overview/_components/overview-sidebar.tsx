"use client";

import { ActionItems } from "./ActionItems";
import { OverviewErrorBoundary } from "./OverviewErrorBoundary";
import { AIUpgradePrompt } from "@/components/billing/ai-upgrade-prompt";
import { Sparkles, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import type { DailyBriefData } from "@/app/data/overview";

// ============================================================================
// Mock Data for Free Tier Preview
// ============================================================================

const MOCK_REVIEW_DRAFTS = [
  {
    id: "mock-1",
    reviewId: "mock-r1",
    draftReply:
      "Thank you so much for your wonderful review! We're thrilled to hear you had a great experience with us. Your feedback means the world to our team. We look forward to serving you again soon!",
    confidence: "0.92",
    status: "pending" as const,
    createdAt: new Date(),
    review: {
      reviewerName: "Sarah M.",
      starRating: 5,
      comment: "Amazing service! The team was very professional and helpful.",
      reviewDate: new Date(),
    },
  },
  {
    id: "mock-2",
    reviewId: "mock-r2",
    draftReply:
      "We sincerely apologize for the inconvenience you experienced. We take your feedback seriously and have already taken steps to address this issue. Please reach out to us directly so we can make things right.",
    confidence: "0.87",
    status: "pending" as const,
    createdAt: new Date(),
    review: {
      reviewerName: "Ahmed K.",
      starRating: 2,
      comment: "Waited too long for my appointment. Not happy with the delay.",
      reviewDate: new Date(),
    },
  },
];

const MOCK_SUGGESTED_POSTS = [
  {
    id: "mock-p1",
    content:
      "🎉 Thank you for making us your trusted choice! We're proud to serve our amazing community with dedication and excellence every single day.",
    imageUrl: null,
    imagePrompt: "A warm, inviting business storefront with happy customers",
    status: "pending" as const,
    scheduledFor: null,
    topicType: "engagement",
    createdAt: new Date(),
  },
];

// ============================================================================
// Free Tier Overlay
// ============================================================================

function FreeTierOverlay(): React.JSX.Element {
  const router = useRouter();
  const t = useTranslations("billing");

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center">
      {/* Blur backdrop */}
      <div className="absolute inset-0 backdrop-blur-[3px] bg-zinc-950/40" />

      {/* CTA Card */}
      <div className="relative z-10 mx-6 p-6 rounded-2xl border border-purple-500/20 bg-zinc-950/90 backdrop-blur-xl text-center space-y-4 shadow-2xl shadow-purple-500/10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-purple-500/20 to-indigo-500/20 ring-1 ring-purple-500/30">
          <Sparkles className="h-7 w-7 text-purple-400" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-white flex items-center justify-center gap-2">
            <Lock className="h-4 w-4 text-purple-400" />
            {t("ai_assistant_title") || "AI Assistant"}
          </h3>
          <p className="text-sm text-zinc-400 leading-relaxed max-w-[260px] mx-auto">
            {t("ai_sidebar_preview_desc") ||
              "AI automatically drafts review replies & suggests posts. Approve with one click."}
          </p>
        </div>
        <Button
          onClick={() => router.push("/pricing")}
          className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 shadow-lg shadow-purple-500/20"
        >
          <Sparkles className="h-4 w-4 mr-2" />
          {t("unlock_ai") || "Unlock AI Features"}
        </Button>
      </div>
    </div>
  );
}

// ============================================================================
// Main Sidebar Component
// ============================================================================

interface OverviewSidebarProps {
  briefData: DailyBriefData | null;
  isFreeTier: boolean;
  locationId: string;
  handleApproveDraft: (id: string) => void;
  handleRejectDraft: (id: string) => void;
  handleEditDraft: (id: string, reply: string) => void;
  handleApprovePost: (id: string) => void;
  handleRejectPost: (id: string) => void;
}

export function OverviewSidebar({
  briefData,
  isFreeTier,
  locationId,
  handleApproveDraft,
  handleRejectDraft,
  handleEditDraft,
  handleApprovePost,
  handleRejectPost,
}: OverviewSidebarProps): React.JSX.Element {
  return (
    <aside className="hidden lg:flex lg:w-96 flex-col border-l border-border bg-card backdrop-blur-xl overflow-auto scrollbar-thin relative">
      <div className="absolute inset-0 bg-mesh opacity-50 pointer-events-none" />

      {/* Free tier: show mock data with blur overlay */}
      {isFreeTier && (
        <>
          <FreeTierOverlay />
          <div
            className="p-4 pointer-events-none select-none"
            aria-hidden="true"
          >
            <ActionItems
              reviewDrafts={MOCK_REVIEW_DRAFTS}
              suggestedPosts={MOCK_SUGGESTED_POSTS}
            />
          </div>
        </>
      )}

      {/* Paid tier: real action items or empty state */}
      {!isFreeTier && briefData !== null && (
        <OverviewErrorBoundary>
          <ActionItems
            reviewDrafts={briefData.reviewDrafts.filter(
              (d) => d.status === "pending",
            )}
            suggestedPosts={briefData.suggestedPosts.filter(
              (p) => p.status === "pending",
            )}
            locationId={locationId}
            onApproveDraft={handleApproveDraft}
            onRejectDraft={handleRejectDraft}
            onEditDraft={handleEditDraft}
            onApprovePost={handleApprovePost}
            onRejectPost={handleRejectPost}
          />
        </OverviewErrorBoundary>
      )}

      {/* Paid tier: no brief data yet */}
      {!isFreeTier && briefData === null && (
        <div className="p-4 relative z-10">
          <ActionItems
            reviewDrafts={[]}
            suggestedPosts={[]}
            locationId={locationId}
          />
        </div>
      )}
    </aside>
  );
}
