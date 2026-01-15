/**
 * Tool UI Examples - Reference implementations for ToolGuard and PreviewModal
 *
 * These are example components showing how to use the freemium wrappers.
 * Copy and adapt these patterns for your own tools.
 */

"use client";

import { useState } from "react";
import { CheckCircle2, Sparkles, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUserPlan } from "@/hooks/use-user-plan";
import { ToolGuard } from "./tool-guard";
import { PreviewModal } from "./preview-modal";

// ============================================================================
// Example 1: SEO Optimization Tool with ToolGuard
// ============================================================================

interface SEOSuggestion {
  title: string;
  description: string;
  keywords: string[];
}

export function SEOOptimizerExample() {
  const { features } = useUserPlan();
  const [isApplying, setIsApplying] = useState(false);

  const _currentSEO: SEOSuggestion = {
    title: "My Business",
    description: "We offer services",
    keywords: [],
  };

  const suggestedSEO: SEOSuggestion = {
    title: "Premium Business Services | Trusted by 1000+ Clients",
    description:
      "Expert business solutions with 24/7 support. Free consultation. Get started today!",
    keywords: ["business services", "consulting", "professional"],
  };

  const handleApply = async () => {
    setIsApplying(true);
    try {
      // Apply SEO changes via API
      await new Promise((resolve) => setTimeout(resolve, 1000));
      console.warn("SEO applied!");
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <ToolGuard
      hasAccess={features.ai}
      featureName="AI SEO Optimization"
      featureDescription="Optimize your business profile SEO with AI-powered suggestions"
      recommendedPlan="pro"
      blurContent={false}
      allowCopy={true}
      copyContent={`Title: ${suggestedSEO.title}\nDescription: ${suggestedSEO.description}`}
      actionButton={{
        label: "Apply SEO Changes",
        onClick: handleApply,
        icon: <TrendingUp className="size-4" />,
        isLoading: isApplying,
      }}
    >
      <div className="space-y-3 p-4 rounded-lg bg-zinc-900/50 border border-white/5">
        {/* Title */}
        <div>
          <p className="text-xs text-zinc-500 mb-1">Optimized Title</p>
          <p className="text-sm text-white font-medium">{suggestedSEO.title}</p>
        </div>

        {/* Description */}
        <div>
          <p className="text-xs text-zinc-500 mb-1">Optimized Description</p>
          <p className="text-sm text-zinc-300">{suggestedSEO.description}</p>
        </div>

        {/* Keywords */}
        <div>
          <p className="text-xs text-zinc-500 mb-1">Keywords</p>
          <div className="flex flex-wrap gap-1">
            {suggestedSEO.keywords.map((keyword) => (
              <span
                key={keyword}
                className="text-xs px-2 py-1 rounded bg-[#FF8C00]/20 text-[#FF8C00]"
              >
                {keyword}
              </span>
            ))}
          </div>
        </div>
      </div>
    </ToolGuard>
  );
}

// ============================================================================
// Example 2: Profile Update with PreviewModal
// ============================================================================

interface ProfileData {
  name: string;
  description: string;
  hours: string;
}

export function ProfileUpdateExample() {
  const { features } = useUserPlan();
  const [showPreview, setShowPreview] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const currentProfile: ProfileData = {
    name: "My Business",
    description: "We offer services",
    hours: "Mon-Fri 9-5",
  };

  const optimizedProfile: ProfileData = {
    name: "My Business | Premium Services & Support",
    description:
      "Award-winning business services with 10+ years of experience. Trusted by over 1,000 satisfied clients. Free consultation available!",
    hours: "Mon-Fri 8AM-8PM, Sat 9AM-5PM",
  };

  const handleUpdate = async () => {
    setIsUpdating(true);
    try {
      // Apply profile changes via API
      await new Promise((resolve) => setTimeout(resolve, 1000));
      console.warn("Profile updated!");
      setShowPreview(false);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <>
      {/* AI Suggestions Display */}
      <div className="space-y-4">
        <div className="p-4 rounded-lg bg-gradient-to-br from-[#FF8C00]/10 to-orange-600/5 border border-[#FF8C00]/20">
          <div className="flex items-start gap-3">
            <Sparkles className="size-5 text-[#FF8C00] flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-white mb-1">
                AI Profile Optimization Ready
              </h4>
              <p className="text-xs text-zinc-400 mb-3">
                I've analyzed your profile and prepared optimized content
              </p>
              <Button
                onClick={() => setShowPreview(true)}
                className="bg-gradient-to-r from-[#FF8C00] to-orange-600 h-9"
              >
                <Sparkles className="size-4 mr-2" />
                Preview Changes
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      <PreviewModal
        open={showPreview}
        onClose={() => setShowPreview(false)}
        type="profile"
        before={
          <div className="space-y-2">
            <p className="text-sm font-medium text-white">
              {currentProfile.name}
            </p>
            <p className="text-xs text-zinc-400">
              {currentProfile.description}
            </p>
            <p className="text-xs text-zinc-500">{currentProfile.hours}</p>
          </div>
        }
        after={
          <div className="space-y-2">
            <p className="text-sm font-medium text-white">
              {optimizedProfile.name}
            </p>
            <p className="text-xs text-zinc-300">
              {optimizedProfile.description}
            </p>
            <p className="text-xs text-zinc-400">{optimizedProfile.hours}</p>
          </div>
        }
        featureName="AI Profile Optimization"
        featureDescription="Let AI optimize your profile with proven SEO techniques"
        hasAccess={features.ai}
        onConfirm={handleUpdate}
        isConfirming={isUpdating}
        recommendedPlan="starter"
      />
    </>
  );
}

// ============================================================================
// Example 3: Batch Action with ToolGuard
// ============================================================================

interface ReviewDraft {
  id: string;
  reviewerName: string;
  rating: number;
  draftReply: string;
}

export function BatchApprovalExample() {
  const { features } = useUserPlan();
  const [isApproving, setIsApproving] = useState(false);

  const drafts: ReviewDraft[] = [
    {
      id: "1",
      reviewerName: "John Doe",
      rating: 5,
      draftReply:
        "Thank you so much for your wonderful review! We're thrilled to hear you enjoyed our service. 😊",
    },
    {
      id: "2",
      reviewerName: "Jane Smith",
      rating: 4,
      draftReply:
        "We appreciate your feedback! Thank you for choosing us. Looking forward to serving you again!",
    },
    {
      id: "3",
      reviewerName: "Bob Johnson",
      rating: 5,
      draftReply:
        "Your kind words mean the world to us! Thank you for being an amazing customer! 🙏",
    },
  ];

  const handleBatchApprove = async () => {
    setIsApproving(true);
    try {
      // Approve all drafts via API
      await new Promise((resolve) => setTimeout(resolve, 1500));
      console.warn("All drafts approved!");
    } finally {
      setIsApproving(false);
    }
  };

  return (
    <ToolGuard
      hasAccess={features.ai}
      featureName="Batch Approve AI Replies"
      featureDescription="Approve and post all high-confidence AI replies with one click"
      recommendedPlan="starter"
      blurContent={false}
      actionButton={{
        label: `Approve All (${drafts.length})`,
        onClick: handleBatchApprove,
        icon: <CheckCircle2 className="size-4" />,
        variant: "default",
        isLoading: isApproving,
      }}
    >
      <div className="space-y-2">
        {drafts.map((draft) => (
          <div
            key={draft.id}
            className="p-3 rounded-lg bg-zinc-800/30 border border-zinc-700/30"
          >
            <div className="flex items-center gap-2 mb-1">
              <p className="text-xs font-medium text-white">
                {draft.reviewerName}
              </p>
              <span className="text-xs text-[#FF8C00]">
                {"⭐".repeat(draft.rating)}
              </span>
            </div>
            <p className="text-xs text-zinc-400">{draft.draftReply}</p>
          </div>
        ))}
      </div>
    </ToolGuard>
  );
}

// ============================================================================
// Example 4: Blurred Post Content
// ============================================================================

export function PostContentExample() {
  const { features } = useUserPlan();
  const [isPublishing, setIsPublishing] = useState(false);

  const postContent = `🎉 Exciting news! We're launching our new premium service line!

Experience the difference with:
✨ 24/7 dedicated support
🚀 Lightning-fast delivery
💎 Premium quality guaranteed

Book your consultation today and get 20% off your first order!

#BusinessServices #PremiumQuality #CustomerFirst`;

  const handlePublish = async () => {
    setIsPublishing(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      console.warn("Post published!");
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <ToolGuard
      hasAccess={features.ai}
      featureName="AI Post Publishing"
      featureDescription="Publish AI-generated posts directly to your Google Business Profile"
      recommendedPlan="starter"
      blurContent={true} // ← Content will be blurred for free users
      allowCopy={true}
      copyContent={postContent}
      lockedMessage="Upgrade to unlock AI-generated posts"
      actionButton={{
        label: "Publish to Google",
        onClick: handlePublish,
        icon: <Sparkles className="size-4" />,
        isLoading: isPublishing,
      }}
    >
      <div className="p-4 rounded-lg bg-zinc-900/50 border border-white/5">
        <p className="text-sm text-zinc-300 whitespace-pre-wrap">
          {postContent}
        </p>
      </div>
    </ToolGuard>
  );
}
