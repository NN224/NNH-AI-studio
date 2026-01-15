"use client";

import { useState, useEffect, useRef, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useTranslations } from "next-intl";
import { Send, Bot, User, Loader2, Sparkles, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";

// Overview Components
import {
  ActionItems,
  StatsOverview,
  EmptyStateOnboarding,
  NotificationSettings,
} from "@/components/dashboard/overview";
import { DailyBriefCard } from "@/components/dashboard/overview/DailyBriefCard";
import { AILearningIndicator } from "@/components/dashboard/overview/AILearningIndicator";

// Actions
import {
  approveReviewDraft,
  rejectReviewDraft,
  updateReviewDraft,
  approveSuggestedPost,
  rejectSuggestedPost,
  batchApproveReviewDrafts,
} from "@/app/actions/overview";
import { triggerDailyBrief } from "@/app/actions/daily-brief";

// Types
import type { LocationDetail } from "@/app/data/locations";
import type { DailyBriefData, AiLearningStats } from "@/app/data/overview";
import { MarkdownRenderer } from "@/components/agent/markdown-renderer";
import { ChatLoading } from "@/components/agent/chat-loading";

// ============================================================================
// Types
// ============================================================================

interface LocationOverviewClientProps {
  location: LocationDetail;
  briefData: DailyBriefData | null;
  learningStats: AiLearningStats | null;
}

// ============================================================================
// Main Component
// ============================================================================

export function LocationOverviewClient({
  location,
  briefData,
  learningStats: _learningStats,
}: LocationOverviewClientProps) {
  const _t = useTranslations("agent");
  const router = useRouter();
  const locationId = location.id;

  // State
  const [input, setInput] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [_isPending, startTransition] = useTransition();
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Refresh callback for components
  const handleRefresh = () => {
    router.refresh();
  };

  // Refs
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Calculate counts
  const hasPendingTasks = briefData
    ? briefData.reviewDrafts.length > 0 || briefData.suggestedPosts.length > 0
    : false;

  // Check if this is an empty state (new user onboarding)
  const isEmptyState =
    briefData !== null &&
    briefData.reviewDrafts.length === 0 &&
    briefData.suggestedPosts.length === 0;

  const highConfidenceDrafts = briefData
    ? briefData.reviewDrafts.filter((d) => {
        const conf = parseFloat(d.confidence || "0");
        return conf >= 0.85;
      })
    : [];

  // Chat transport
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: {
          locationId,
          activeTab: "overview",
        },
      }),
    [locationId],
  );

  // Chat hook
  const { messages, sendMessage, setMessages, status } = useChat({
    transport,
    onError: (error) => {
      const errorString = String(error);
      if (
        errorString.includes("AI_NOT_AVAILABLE") ||
        errorString.includes("Upgrade")
      ) {
        toast.error("Upgrade to access AI features", {
          action: {
            label: "Upgrade",
            onClick: () => (window.location.href = "/pricing"),
          },
        });
      } else {
        toast.error("Failed to send message. Please try again.");
      }
    },
  });

  const isLoading = status === "streaming" || status === "submitted";

  // Empty state - add welcome message
  useEffect(() => {
    if (messages.length === 0 && briefData !== null) {
      const welcomeMessage = getWelcomeMessage(briefData);
      setMessages([
        {
          id: "welcome",
          role: "assistant",
          parts: [{ type: "text", text: welcomeMessage }],
        },
      ]);
    }
  }, [briefData, messages.length, setMessages]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Handle send message
  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    textareaRef.current?.focus();

    await sendMessage({
      role: "user",
      parts: [{ type: "text", text: userMessage }],
    });
  };

  // Handle keyboard shortcuts
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Handle batch approve all high-confidence drafts (legacy - not used with DailyBriefCard)
  const _handleBatchApprove = async () => {
    if (!briefData || highConfidenceDrafts.length === 0) return;

    const draftIds = highConfidenceDrafts.map((d) => d.id);

    startTransition(async () => {
      const result = await batchApproveReviewDrafts({ draftIds });

      if (result.success) {
        toast.success(`${draftIds.length} drafts approved!`);
        // Refresh page to update data
        window.location.reload();
      } else {
        toast.error(result.error || "Failed to approve drafts");
      }
    });
  };

  // Handle individual draft actions
  const handleApproveDraft = async (draftId: string) => {
    const result = await approveReviewDraft({ draftId });
    if (result.success) {
      toast.success("Draft approved!");
      window.location.reload();
    } else {
      toast.error(result.error || "Failed to approve draft");
    }
  };

  const handleRejectDraft = async (draftId: string) => {
    const result = await rejectReviewDraft({ draftId });
    if (result.success) {
      toast.success("Draft rejected");
      window.location.reload();
    } else {
      toast.error(result.error || "Failed to reject draft");
    }
  };

  const handleEditDraft = async (draftId: string, newReply: string) => {
    const result = await updateReviewDraft({ draftId, draftReply: newReply });
    if (result.success) {
      toast.success("Draft updated!");
      window.location.reload();
    } else {
      toast.error(result.error || "Failed to update draft");
    }
  };

  // Handle post actions
  const handleApprovePost = async (postId: string) => {
    const result = await approveSuggestedPost({ postId });
    if (result.success) {
      toast.success("Post approved!");
      window.location.reload();
    } else {
      toast.error(result.error || "Failed to approve post");
    }
  };

  const handleRejectPost = async (postId: string) => {
    const result = await rejectSuggestedPost({ postId });
    if (result.success) {
      toast.success("Post rejected");
      window.location.reload();
    } else {
      toast.error(result.error || "Failed to reject post");
    }
  };

  // 🚀 Handle Start AI Analysis (Onboarding)
  const handleStartAnalysis = async () => {
    setIsAnalyzing(true);

    try {
      const result = await triggerDailyBrief({ locationId });

      if (result.success && result.data) {
        const { draftsCreated, postsCreated } = result.data;

        toast.success(
          <div>
            <p className="font-semibold">Analysis Complete! 🎉</p>
            <p className="text-xs mt-1">
              Generated {draftsCreated} reply draft
              {draftsCreated !== 1 ? "s" : ""} and {postsCreated} post
              suggestion{postsCreated !== 1 ? "s" : ""}
            </p>
          </div>,
        );

        // Reload page to show new data
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } else {
        toast.error(result.error || "Failed to generate suggestions");
        setIsAnalyzing(false);
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to start analysis. Please try again.",
      );
      setIsAnalyzing(false);
    }
  };

  // ============================================================================
  // Render
  // ============================================================================

  // 🎯 ONBOARDING: Show empty state with "Start Analysis" button
  if (isEmptyState || isAnalyzing) {
    return (
      <EmptyStateOnboarding
        locationName={location.locationName}
        onStartAnalysis={handleStartAnalysis}
        isAnalyzing={isAnalyzing}
      />
    );
  }

  return (
    <div className="h-full flex flex-col lg:flex-row gap-6 p-4 lg:p-6">
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col gap-6 min-w-0">
        {/* Daily Brief - Only show if there are pending tasks */}
        {briefData && hasPendingTasks && (
          <DailyBriefCard
            userName={location.locationName.split(" ")[0]} // First word of location name
            locationId={locationId}
            drafts={briefData.reviewDrafts.map((d) => ({
              id: d.id,
              reviewId: d.reviewId,
              draftReply: d.draftReply,
              confidence: d.confidence || "0.5",
              status: d.status as
                | "pending"
                | "approved"
                | "rejected"
                | "edited",
              createdAt: d.createdAt,
            }))}
            posts={briefData.suggestedPosts.map((p) => ({
              id: p.id,
              content: p.content,
              status: p.status as "pending" | "approved" | "rejected",
              scheduledFor: p.scheduledFor,
              topicType: p.topicType,
              createdAt: p.createdAt,
            }))}
            onRefresh={handleRefresh}
          />
        )}

        {/* Stats Overview */}
        {briefData && (
          <StatsOverview
            newReviews24h={briefData.quickStats.newReviews24h}
            pendingReplies={briefData.quickStats.pendingReplies}
            averageRating24h={briefData.quickStats.averageRating24h}
            urgentReviews={briefData.quickStats.urgentReviews}
          />
        )}

        {/* Agent Chat Interface - Takes flex-1 to fill remaining space */}
        <Card className="flex-1 flex flex-col min-h-[500px] border-[#FF8C00]/20 bg-gradient-to-br from-[#0B0B0F] to-zinc-900/50">
          {/* Chat Header */}
          <div className="flex items-center justify-between p-4 border-b border-zinc-800">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-gradient-to-br from-[#FF8C00] to-orange-600 flex items-center justify-center shadow-lg shadow-[#FF8C00]/20">
                <Sparkles className="size-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold">AI Assistant</h2>
                <p className="text-xs text-muted-foreground">
                  {location.locationName}
                </p>
              </div>
            </div>

            {/* Mobile sidebar toggle */}
            <Button
              variant="ghost"
              size="sm"
              className="lg:hidden"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              {sidebarOpen ? (
                <X className="size-5" />
              ) : (
                <Menu className="size-5" />
              )}
            </Button>
          </div>

          {/* Chat Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((message, index) => (
              <div
                key={message.id || index}
                className={cn(
                  "flex gap-3",
                  message.role === "user" ? "justify-end" : "justify-start",
                )}
              >
                {/* Assistant Avatar */}
                {message.role === "assistant" && (
                  <Avatar className="size-8 shrink-0">
                    <AvatarFallback className="bg-gradient-to-br from-[#FF8C00] to-orange-600">
                      <Bot className="size-4 text-white" />
                    </AvatarFallback>
                  </Avatar>
                )}

                {/* Message Content */}
                <div
                  className={cn(
                    "max-w-[80%] rounded-2xl px-4 py-3",
                    message.role === "user"
                      ? "bg-[#FF8C00] text-white"
                      : "bg-zinc-900/50 border border-zinc-800",
                  )}
                >
                  {message.role === "assistant" ? (
                    <MarkdownRenderer content={getMessageText(message)} />
                  ) : (
                    <p className="text-sm whitespace-pre-wrap">
                      {getMessageText(message)}
                    </p>
                  )}
                </div>

                {/* User Avatar */}
                {message.role === "user" && (
                  <Avatar className="size-8 shrink-0">
                    <AvatarFallback className="bg-blue-500">
                      <User className="size-4 text-white" />
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))}

            {/* Loading Indicator */}
            {isLoading && <ChatLoading />}
          </div>

          {/* Chat Input */}
          <div className="p-4 border-t border-zinc-800">
            <div className="flex gap-2">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask me anything about your business..."
                className="min-h-[60px] resize-none"
                disabled={isLoading}
              />
              <Button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className="shrink-0 bg-gradient-to-r from-[#FF8C00] to-orange-600 hover:from-[#FF8C00]/90 hover:to-orange-600/90"
              >
                {isLoading ? (
                  <Loader2 className="size-5 animate-spin" />
                ) : (
                  <Send className="size-5" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Press Enter to send, Shift+Enter for new line
            </p>
          </div>
        </Card>
      </div>

      {/* Sidebar - Action Items (Desktop: always visible, Mobile: toggle) */}
      <aside
        className={cn(
          "w-full lg:w-96 space-y-6 shrink-0",
          "lg:block", // Always visible on desktop
          sidebarOpen ? "block" : "hidden", // Toggle on mobile
        )}
      >
        {briefData ? (
          <ActionItems
            reviewDrafts={briefData.reviewDrafts}
            suggestedPosts={briefData.suggestedPosts}
            onApproveDraft={handleApproveDraft}
            onRejectDraft={handleRejectDraft}
            onEditDraft={handleEditDraft}
            onApprovePost={handleApprovePost}
            onRejectPost={handleRejectPost}
          />
        ) : (
          <EmptyStateSidebar locationName={location.locationName} />
        )}

        {/* AI Learning Indicator - Now fetches its own data */}
        <AILearningIndicator />

        {/* Notification Settings */}
        <NotificationSettings />
      </aside>
    </div>
  );
}

// ============================================================================
// Helper Components
// ============================================================================

/**
 * Empty State Sidebar
 * Shown when there's no data yet (new location)
 */
function EmptyStateSidebar({ locationName }: { locationName: string }) {
  return (
    <Card className="p-6 text-center border-dashed">
      <div className="size-16 mx-auto rounded-full bg-[#FF8C00]/10 flex items-center justify-center mb-4">
        <Sparkles className="size-8 text-[#FF8C00]" />
      </div>
      <h3 className="text-lg font-semibold mb-2">Welcome to {locationName}!</h3>
      <p className="text-sm text-muted-foreground mb-4">
        Your AI assistant is ready to help. As reviews come in, you'll see
        AI-generated drafts and suggestions here.
      </p>
      <div className="text-xs text-muted-foreground space-y-1">
        <p>✓ Auto-reply suggestions</p>
        <p>✓ Post content ideas</p>
        <p>✓ Smart insights</p>
      </div>
    </Card>
  );
}

// ============================================================================
// Helper Functions
// ============================================================================

interface MessagePart {
  type: string;
  text?: string;
}

interface UIMessage {
  parts?: MessagePart[];
  content?: string | unknown;
}

/**
 * Extract text content from UIMessage
 */
function getMessageText(message: UIMessage): string {
  // Try parts first
  if (message.parts && Array.isArray(message.parts)) {
    const textParts = message.parts
      .filter((part) => part.type === "text")
      .map((part) => part.text || "")
      .filter(Boolean)
      .join("");
    if (textParts) return textParts;
  }

  // Fallback to content property
  if (typeof message.content === "string") {
    return message.content;
  }

  return "";
}

/**
 * Generate welcome message based on brief data
 */
function getWelcomeMessage(briefData: DailyBriefData): string {
  const { reviewDrafts, suggestedPosts, quickStats } = briefData;

  // New location - no data yet
  if (
    reviewDrafts.length === 0 &&
    suggestedPosts.length === 0 &&
    quickStats.newReviews24h === 0
  ) {
    return `# Welcome! 👋

I'm your AI assistant, here to help you manage your business profile.

**What I can help with:**
- 🌟 Draft replies to customer reviews
- 📝 Create engaging posts
- 📊 Analyze your performance
- 💡 Suggest improvements

**Getting Started:**
- Ask me anything about your business
- I'll start generating suggestions as reviews come in
- You can approve, edit, or reject my suggestions

Try asking: "What should I post about this week?" or "How can I improve my ratings?"`;
  }

  // Has pending tasks
  if (reviewDrafts.length > 0 || suggestedPosts.length > 0) {
    const parts = [];

    if (reviewDrafts.length > 0) {
      parts.push(
        `📝 **${reviewDrafts.length} review draft${reviewDrafts.length > 1 ? "s" : ""}** ready for your review`,
      );
    }

    if (suggestedPosts.length > 0) {
      parts.push(
        `📱 **${suggestedPosts.length} post suggestion${suggestedPosts.length > 1 ? "s" : ""}** waiting for approval`,
      );
    }

    if (quickStats.urgentReviews > 0) {
      parts.push(
        `⚠️ **${quickStats.urgentReviews} urgent review${quickStats.urgentReviews > 1 ? "s" : ""}** need${quickStats.urgentReviews === 1 ? "s" : ""} attention`,
      );
    }

    return `# Let's tackle today's tasks! 🚀

${parts.join("\n")}

Check the sidebar to review my suggestions. I learn from every edit you make to provide better drafts in the future.

What would you like to focus on today?`;
  }

  // Has activity but no pending tasks
  return `# All caught up! ✅

You have **${quickStats.newReviews24h} new review${quickStats.newReviews24h !== 1 ? "s" : ""}** in the last 24 hours${quickStats.averageRating24h ? ` with an average rating of **${quickStats.averageRating24h.toFixed(1)}** stars` : ""}.

No pending tasks right now. I'll keep monitoring for new reviews and opportunities.

How can I help you today?`;
}
