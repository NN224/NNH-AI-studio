// components/agent/agent-interface.tsx
"use client";

import { useChat, type UIMessage } from "@ai-sdk/react";
import { useTranslations } from "next-intl";
import { DefaultChatTransport } from "ai";
import { useEffect, useRef, useState, useMemo } from "react";
import { useAgentStore, type StoredMessage } from "@/lib/store/agent-store";
import {
  Send,
  Loader2,
  Bot,
  User,
  Check,
  Edit2,
  Copy,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  Sparkles,
  Crown,
  Maximize2,
  Minimize2,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { EmptyChatState } from "@/components/agent/empty-chat-state";
import { ChatLoading } from "@/components/agent/chat-loading";
import { ApprovalDialog } from "./approval-dialog";
import { executeReplyToReview, executeCreatePost } from "@/lib/agent/actions";
import { ThoughtProcess } from "@/components/agent/thought-process";
import { MarkdownRenderer } from "@/components/agent/markdown-renderer";
import { ReplyApprovalCard } from "@/components/agent/tool-ui/reply-approval-card";

interface AgentInterfaceProps {
  locationId?: string;
  chatId?: string;
  activeTab?: string;
  className?: string;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  /** Auto-trigger daily briefing when component mounts (Overview tab) */
  autoTriggerBriefing?: boolean;
}

/**
 * Helper to extract text content from a UIMessage
 * Handles both 'parts' array and direct 'content' string
 */
function getMessageText(message: UIMessage): string {
  // First try parts array
  if (
    message.parts &&
    Array.isArray(message.parts) &&
    message.parts.length > 0
  ) {
    const textParts = message.parts
      .filter((part) => {
        // Check for text type parts
        if (part.type === "text") return true;
        // Skip tool invocations
        if (part.type === "tool-invocation" || part.type === "step-start")
          return false;
        return false;
      })
      .map((part) => {
        // Cast to access text property
        const textPart = part as { type: "text"; text: string };
        return textPart.text || "";
      })
      .filter(Boolean)
      .join("");

    if (textParts) {
      return textParts;
    }
  }

  // Fallback to content property (for older API or loaded messages)
  const msgWithContent = message as unknown as { content?: string };
  if (msgWithContent.content && typeof msgWithContent.content === "string") {
    return msgWithContent.content;
  }

  return "";
}

/**
 * AI Co-Pilot Chat Interface Component
 *
 * Features:
 * - Streaming chat using useChat hook
 * - User messages (right aligned, blue background)
 * - Assistant messages (left aligned, gray background)
 * - Generative UI for tool invocations (draft_reply)
 * - Auto-scroll to bottom on new tokens
 * - Clean input area with send icon
 */
export function AgentInterface({
  locationId,
  chatId,
  activeTab,
  className,
  isExpanded = false,
  onToggleExpand,
  autoTriggerBriefing = false,
}: AgentInterfaceProps) {
  const t = useTranslations("agent");
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [input, setInput] = useState("");
  const previousTabRef = useRef<string | undefined>(activeTab);
  const [pendingApproval, setPendingApproval] = useState<{
    action: "reply_to_review" | "create_post";
    preview: string;
    data: {
      reviewId?: string;
      replyText?: string;
      locationId?: string;
      content?: string;
      callToAction?: string;
      usedDNA?: {
        tone: string;
        emojis: boolean;
        discount: boolean;
      };
    };
  } | null>(null);

  // Get page context and pending prompt from Zustand store
  const pageContext = useAgentStore((state) => state.context);
  const pendingPrompt = useAgentStore((state) => state.pendingPrompt);
  const setPendingPrompt = useAgentStore((state) => state.setPendingPrompt);
  // Tab messages persistence
  const getTabMessages = useAgentStore((state) => state.getTabMessages);
  const setTabMessages = useAgentStore((state) => state.setTabMessages);

  // Memoize transport to recreate when context changes
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: {
          locationId,
          chatId,
          activeTab,
          // Send page context so AI knows what user is looking at
          pageContext:
            pageContext.pageType !== "general" ? pageContext : undefined,
        },
      }),
    [locationId, chatId, activeTab, pageContext],
  );

  const [initialMessagesLoaded, setInitialMessagesLoaded] = useState(false);

  const [upgradeRequired, setUpgradeRequired] = useState(false);
  const [subscriptionChecked, setSubscriptionChecked] = useState(false);

  // Check subscription status on mount to show upgrade banner immediately
  useEffect(() => {
    async function checkSubscription() {
      try {
        const { getSubscriptionStatus } =
          await import("@/app/actions/subscription");
        const result = await getSubscriptionStatus({});
        if (result.success && result.data) {
          setUpgradeRequired(!result.data.canUseAI);
        }
      } catch (error) {
        console.error("Failed to check subscription:", error);
      } finally {
        // Mark subscription as checked regardless of success/failure
        setSubscriptionChecked(true);
      }
    }
    checkSubscription();
  }, []);

  const {
    messages,
    sendMessage,
    setMessages,
    status,
    error: chatError,
  } = useChat({
    transport,
    onError: (error) => {
      // Check if it's an upgrade required error
      const errorString = String(error);
      if (
        errorString.includes("AI_NOT_AVAILABLE") ||
        errorString.includes("Upgrade to Starter") ||
        errorString.includes("403") ||
        errorString.includes("Forbidden")
      ) {
        setUpgradeRequired(true);
        toast.error("Upgrade to Starter plan to use AI features", {
          action: {
            label: "Upgrade",
            onClick: () => (window.location.href = "/pricing"),
          },
        });
      } else {
        toast.error("Failed to send message. Please try again.");
      }
    },
    // NOTE: Interaction tracking is now handled in /api/chat/route.ts
    // to capture actual response times and tool calls
  });

  // Also check chatError state for upgrade required
  useEffect(() => {
    if (chatError) {
      const errorString = String(chatError);
      if (
        errorString.includes("AI_NOT_AVAILABLE") ||
        errorString.includes("Upgrade to Starter") ||
        errorString.includes("403") ||
        errorString.includes("Forbidden")
      ) {
        setUpgradeRequired(true);
      }
    }
  }, [chatError]);

  // Load existing chat messages (from DB for chatId, or from store for tab)
  useEffect(() => {
    async function loadChatMessages() {
      // If we have a chatId, load from database
      if (chatId) {
        try {
          const response = await fetch(`/api/chat?chatId=${chatId}`);
          if (!response.ok) {
            throw new Error("Failed to load chat");
          }

          const data = await response.json();
          if (data.messages && data.messages.length > 0) {
            // Convert DB messages to UIMessage format
            const uiMessages: UIMessage[] = data.messages.map(
              (msg: {
                id: string;
                role: string;
                content: string;
                createdAt: string;
              }) => ({
                id: msg.id,
                role: msg.role as "user" | "assistant",
                parts: [{ type: "text" as const, text: msg.content }],
                createdAt: new Date(msg.createdAt),
              }),
            );
            setMessages(uiMessages);
          }
        } catch {
          toast.error("Failed to load chat history");
        } finally {
          setInitialMessagesLoaded(true);
        }
        return;
      }

      // No chatId - load from Zustand store for current tab
      if (locationId && activeTab) {
        const savedMessages = getTabMessages(locationId, activeTab);
        if (savedMessages.length > 0) {
          const uiMessages: UIMessage[] = savedMessages.map((m) => ({
            id: m.id,
            role: m.role,
            parts: [{ type: "text" as const, text: m.content }],
            createdAt: new Date(m.createdAt),
          }));
          setMessages(uiMessages);
        }
      }
      setInitialMessagesLoaded(true);
    }

    loadChatMessages();
  }, [chatId, locationId, activeTab, setMessages, getTabMessages]);

  // Helper to convert UIMessage to StoredMessage
  const convertToStoredMessages = (msgs: UIMessage[]): StoredMessage[] => {
    return msgs
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map((m) => {
        // createdAt may exist on the message but not in the type definition
        const msgWithDate = m as UIMessage & { createdAt?: Date };
        return {
          id: m.id,
          role: m.role as "user" | "assistant",
          content: getMessageText(m),
          createdAt:
            msgWithDate.createdAt?.toISOString() || new Date().toISOString(),
        };
      })
      .filter((m) => m.content); // Only keep messages with content
  };

  // Helper to convert StoredMessage to UIMessage
  const convertToUIMessages = (stored: StoredMessage[]): UIMessage[] => {
    return stored.map((m) => ({
      id: m.id,
      role: m.role,
      parts: [{ type: "text" as const, text: m.content }],
      // Note: createdAt is added for display but may not persist in useChat
    }));
  };

  // Save/restore messages when switching between tabs
  useEffect(() => {
    // Only handle if: not in a persistent chat (no chatId) and we have locationId
    if (!chatId && locationId && initialMessagesLoaded) {
      const previousTab = previousTabRef.current;

      // Tab actually changed
      if (previousTab !== activeTab && previousTab !== undefined) {
        // Save current messages to store for previous tab (if any)
        if (messages.length > 0) {
          const storedMsgs = convertToStoredMessages(messages);
          if (storedMsgs.length > 0) {
            setTabMessages(locationId, previousTab, storedMsgs);
          }
        }

        // Load messages for new tab from store
        const savedMessages = getTabMessages(
          locationId,
          activeTab || "overview",
        );
        if (savedMessages.length > 0) {
          setMessages(convertToUIMessages(savedMessages));
        } else {
          // No saved messages, clear for fresh start
          setMessages([]);
        }

        // Clear input if user was typing
        setInput("");
      }

      // Update ref for next comparison
      previousTabRef.current = activeTab;
    }
  }, [
    activeTab,
    chatId,
    locationId,
    initialMessagesLoaded,
    setMessages,
    messages,
    getTabMessages,
    setTabMessages,
  ]);

  // Save messages to store when AI finishes responding (status goes to ready)
  const prevStatusRef = useRef(status);
  useEffect(() => {
    // Save when status changes from streaming/submitted to ready
    const wasLoading =
      prevStatusRef.current === "streaming" ||
      prevStatusRef.current === "submitted";
    const isNowReady = status === "ready";

    if (
      wasLoading &&
      isNowReady &&
      !chatId &&
      locationId &&
      activeTab &&
      messages.length > 0
    ) {
      const storedMsgs = convertToStoredMessages(messages);
      if (storedMsgs.length > 0) {
        // Save to Zustand store
        setTabMessages(locationId, activeTab, storedMsgs);

        // Also save to database if this was an auto-triggered briefing on Overview
        if (
          autoTriggerBriefing &&
          briefingTriggeredRef.current &&
          !briefingContentSavedRef.current &&
          activeTab === "overview"
        ) {
          briefingContentSavedRef.current = true;
          import("@/app/actions/briefing").then(({ saveBriefing }) => {
            saveBriefing({
              locationId,
              briefingType: "daily_overview",
              summary: { messages: storedMsgs },
            }).catch((err) => {
              console.error("Failed to save briefing content:", err);
            });
          });
        }
      }
    }

    prevStatusRef.current = status;
  }, [
    status,
    chatId,
    locationId,
    activeTab,
    messages,
    setTabMessages,
    autoTriggerBriefing,
  ]);

  // Check for pending prompt and send it automatically
  useEffect(() => {
    // Only send if: we have a prompt, messages are loaded, and not currently loading
    const canSend =
      pendingPrompt &&
      initialMessagesLoaded &&
      status !== "streaming" &&
      status !== "submitted";

    if (canSend) {
      const promptToSend = pendingPrompt;
      // Clear the pending prompt first to prevent re-triggering
      setPendingPrompt(null);
      // Small delay to ensure UI is ready
      setTimeout(() => {
        sendMessage({
          role: "user",
          parts: [{ type: "text", text: promptToSend }],
        });
      }, 150);
    }
  }, [
    pendingPrompt,
    initialMessagesLoaded,
    status,
    setPendingPrompt,
    sendMessage,
  ]);

  // Auto-trigger daily briefing when enabled (Overview tab)
  // Cooldown: Only auto-trigger once every 8 hours per location (stored in database)
  const BRIEFING_COOLDOWN_HOURS = 8;
  const briefingTriggeredRef = useRef(false);
  const briefingContentSavedRef = useRef(false); // Track if we've saved content for this session
  const briefingLoadedFromDBRef = useRef(false); // Track if we've loaded content from DB
  const [briefingCooldownPassed, setBriefingCooldownPassed] = useState<
    boolean | null
  >(null);

  // Check briefing cooldown from database and load last briefing content if within cooldown
  useEffect(() => {
    async function checkCooldownAndLoadContent() {
      if (!locationId || !autoTriggerBriefing) {
        setBriefingCooldownPassed(false);
        return;
      }

      try {
        const { checkBriefingCooldown, getLastBriefingContent } =
          await import("@/app/actions/briefing");
        const result = await checkBriefingCooldown({
          locationId,
          cooldownHours: BRIEFING_COOLDOWN_HOURS,
        });

        if (result.success && result.data) {
          setBriefingCooldownPassed(result.data.canTrigger);

          // If within cooldown, no messages in store, and haven't loaded yet, try loading from DB
          if (
            !result.data.canTrigger &&
            initialMessagesLoaded &&
            messages.length === 0 &&
            !briefingLoadedFromDBRef.current
          ) {
            briefingLoadedFromDBRef.current = true;
            const contentResult = await getLastBriefingContent({
              locationId,
              cooldownHours: BRIEFING_COOLDOWN_HOURS,
            });

            if (
              contentResult.success &&
              contentResult.data?.messages &&
              contentResult.data.messages.length > 0
            ) {
              // Found saved messages, restore them
              const savedMsgs = contentResult.data.messages;
              const uiMessages: UIMessage[] = savedMsgs.map((m) => ({
                id: m.id,
                role: m.role,
                parts: [{ type: "text" as const, text: m.content }],
                createdAt: new Date(m.createdAt),
              }));
              setMessages(uiMessages);
              // Also save to Zustand store
              setTabMessages(locationId, activeTab || "overview", savedMsgs);
            } else {
              // No content saved (old record), allow new briefing
              setBriefingCooldownPassed(true);
            }
          }
        } else {
          // On error, allow trigger (fail-open for better UX)
          setBriefingCooldownPassed(true);
        }
      } catch (error) {
        console.error("Failed to check briefing cooldown:", error);
        // On error, allow trigger (fail-open for better UX)
        setBriefingCooldownPassed(true);
      }
    }

    checkCooldownAndLoadContent();
  }, [
    locationId,
    autoTriggerBriefing,
    initialMessagesLoaded,
    messages.length,
    setMessages,
    activeTab,
    setTabMessages,
  ]);

  // Trigger briefing when all conditions are met
  useEffect(() => {
    // Only trigger if:
    // 1. autoTriggerBriefing is enabled
    // 2. Initial messages are loaded
    // 3. No existing messages (fresh chat)
    // 4. Not currently loading
    // 5. Haven't triggered yet in this session (prevent double-trigger)
    // 6. Subscription has been checked (wait for async check)
    // 7. No upgrade required (user has AI access)
    // 8. Cooldown check is complete and passed
    const shouldTrigger =
      autoTriggerBriefing &&
      initialMessagesLoaded &&
      messages.length === 0 &&
      status !== "streaming" &&
      status !== "submitted" &&
      !briefingTriggeredRef.current &&
      subscriptionChecked &&
      !upgradeRequired &&
      briefingCooldownPassed === true;

    if (shouldTrigger && locationId) {
      briefingTriggeredRef.current = true;
      briefingContentSavedRef.current = false; // Reset, will save after AI responds

      // Small delay to ensure UI is ready
      setTimeout(() => {
        sendMessage({
          role: "user",
          parts: [{ type: "text", text: t("prompt_daily_briefing") }],
        });
      }, 300);
    }
  }, [
    autoTriggerBriefing,
    initialMessagesLoaded,
    messages.length,
    status,
    subscriptionChecked,
    upgradeRequired,
    briefingCooldownPassed,
    locationId,
    sendMessage,
    t,
  ]);

  const isLoading = status === "streaming" || status === "submitted";

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);

    // Auto-resize textarea
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    sendMessage({
      role: "user",
      parts: [{ type: "text", text: input }],
    });
    setInput("");
  };

  // Auto-scroll to bottom when new messages arrive or when loading
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  // Reset textarea height when input is cleared
  useEffect(() => {
    if (input === "" && textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }, [input]);

  // Check for approval requests in messages
  useEffect(() => {
    messages.forEach((msg) => {
      if (msg.role === "assistant") {
        const parts = msg.parts || [];
        parts.forEach((part) => {
          if (part.type === "tool-result" && "output" in part && part.output) {
            const result = part.output as {
              requiresApproval?: boolean;
              action?: string;
              preview?: string;
              data?: Record<string, unknown>;
            };

            if (result?.requiresApproval && result.action && result.preview) {
              setPendingApproval({
                action: result.action as "reply_to_review" | "create_post",
                preview: result.preview,
                data: result.data || {},
              });
            }
          }
        });
      }
    });
  }, [messages]);

  const handleApprove = async (editedContent?: string) => {
    if (!pendingApproval) return;

    const { action, data } = pendingApproval;
    const startTime = Date.now();

    try {
      let conversionAction: string | undefined;

      if (action === "reply_to_review") {
        await executeReplyToReview({
          reviewId: data.reviewId as string,
          replyText: editedContent || (data.replyText as string),
        });
        toast.success("Reply posted successfully!");
        conversionAction = "reply_posted";
      } else if (action === "create_post") {
        await executeCreatePost({
          locationId: data.locationId as string,
          content: editedContent || (data.content as string),
          callToAction: data.callToAction as string | undefined,
        });
        toast.success("Post published successfully!");
        conversionAction = "post_created";
      }

      // Track the approval interaction
      const { trackInteractionAction } =
        await import("@/app/actions/analytics");
      await trackInteractionAction({
        chatId: chatId || "",
        locationId: locationId || "",
        interactionType: "approval",
        responseTime: Date.now() - startTime,
        approvalsRequested: 1,
        approvalsGranted: 1,
        conversionAction,
        satisfactionScore: 5, // Assume satisfied when approved
        engagementLevel: "high",
      });
    } catch {
      toast.error("Failed to execute action. Please try again.");

      // Track the rejection
      const { trackInteractionAction } =
        await import("@/app/actions/analytics");
      await trackInteractionAction({
        chatId: chatId || "",
        locationId: locationId || "",
        interactionType: "approval",
        approvalsRequested: 1,
        approvalsRejected: 1,
        satisfactionScore: 2, // Assume dissatisfied when error
        engagementLevel: "medium",
      });
    }

    setPendingApproval(null);
  };

  const handleReject = () => {
    setPendingApproval(null);
    toast.info("Action cancelled.");
  };

  // Format active tab name for display
  const formatTabName = (tab: string) => {
    return tab
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  // Get specialist name based on tab
  const getSpecialistName = (tab: string) => {
    const specialists: Record<string, string> = {
      reviews: "Reviews Specialist",
      posts: "Content Creator",
      insights: "Insights Analyst",
      profile: "Profile Optimizer",
      media: "Media Specialist",
      settings: "Settings Advisor",
      overview: "General Manager",
      attributes: "Profile Optimizer",
    };
    return specialists[tab] || "General Manager";
  };

  const specialistName = activeTab
    ? getSpecialistName(activeTab)
    : "AI Co-Pilot";

  return (
    <div className={cn("flex flex-col h-full", className)}>
      {/* Sticky Header */}
      <div className="shrink-0 px-4 py-3 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="relative flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            <span className="text-sm font-medium">{specialistName}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {activeTab && (
            <span className="text-xs bg-zinc-900 px-2 py-1 rounded-full text-muted-foreground">
              {formatTabName(activeTab)}
            </span>
          )}
          {onToggleExpand && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleExpand}
              className="h-7 w-7 p-0"
              title={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
            >
              {isExpanded ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div
        className={cn(
          "flex-1 overflow-y-auto scrollbar-thin",
          messages.length > 0 || isLoading || !initialMessagesLoaded
            ? "p-3 space-y-3"
            : "", // No extra classes for empty state
        )}
        ref={scrollRef}
      >
        {/* Loading state for existing chat */}
        {!initialMessagesLoaded && chatId && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-sm text-muted-foreground">
              {t("loading_chat")}
            </span>
          </div>
        )}

        {/* Empty state for new chat - full screen with its own input */}
        {messages.length === 0 && !isLoading && initialMessagesLoaded && (
          <EmptyChatState
            locationId={locationId}
            activeTab={activeTab}
            upgradeRequired={upgradeRequired}
            onSuggestedPrompt={(prompt) => {
              // Only send if not upgrade required
              if (!upgradeRequired) {
                sendMessage({
                  role: "user",
                  parts: [{ type: "text", text: prompt }],
                });
              }
            }}
          />
        )}

        {messages.map((message: UIMessage) => {
          // Skip system messages in UI
          if (message.role === "system") return null;

          const isUser = message.role === "user";
          const messageText = getMessageText(message);

          // Collect tool invocations for ThoughtProcess
          const toolInvocations = (
            message.parts?.filter((part) => part.type === "tool-invocation") ||
            []
          ).map((toolPart) => {
            const invocation = toolPart as unknown as {
              type: "tool-invocation";
              toolCallId: string;
              toolName: string;
              args: Record<string, unknown>;
              state: "partial-call" | "call" | "result";
              result?: unknown;
            };
            return {
              toolCallId: invocation.toolCallId,
              toolName: invocation.toolName,
              state: invocation.state,
              args: invocation.args,
              result: invocation.result,
            };
          });

          // Check for review reply approval data from get_review_context tool
          // The tool returns DNA settings and the AI generates the reply in the message
          const reviewContextData = toolInvocations.find(
            (tool) =>
              tool.state === "result" &&
              tool.toolName === "get_review_context" &&
              tool.result,
          );

          // Extract DNA settings if available
          let dnaSettings: {
            tone: string;
            emojis: boolean;
            discount: boolean;
          } | null = null;
          let reviewId: string | null = null;

          if (reviewContextData?.result) {
            const result = reviewContextData.result as {
              reviewId?: string;
              dnaSettings?: {
                tone: string;
                useEmojis: boolean;
                allowDiscount: boolean;
              };
            };
            reviewId = result.reviewId || null;
            if (result.dnaSettings) {
              dnaSettings = {
                tone: result.dnaSettings.tone,
                emojis: result.dnaSettings.useEmojis,
                discount: result.dnaSettings.allowDiscount || false,
              };
            }
          }

          // Check if message has tool parts (for tool invocations display)
          const hasToolParts = toolInvocations.length > 0;

          // If this is an assistant message with review context data and message text,
          // it's likely a generated reply that needs approval
          const isGeneratedReply =
            !isUser &&
            reviewId &&
            dnaSettings &&
            messageText &&
            messageText.length > 20;

          // Skip empty messages unless they have tool parts
          if (!messageText && !hasToolParts) return null;

          return (
            <div
              key={message.id}
              className={cn(
                "flex gap-3 animate-in slide-in-from-bottom-2 fade-in duration-300",
                isUser ? "justify-end" : "justify-start",
              )}
            >
              {!isUser && (
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className="bg-zinc-800">
                    <Bot className="h-4 w-4 text-white/70" />
                  </AvatarFallback>
                </Avatar>
              )}

              <div
                className={cn(
                  "flex flex-col gap-2 max-w-[80%] group",
                  isUser && "items-end",
                )}
              >
                {/* ThoughtProcess - Show BEFORE AI text response */}
                {!isUser && hasToolParts && (
                  <ThoughtProcess tools={toolInvocations} />
                )}

                {/* Message Content - Chat Bubble Design */}
                {messageText && (
                  <div className="relative">
                    <div
                      className={cn(
                        isUser
                          ? "whitespace-pre-wrap text-sm leading-relaxed bg-primary text-primary-foreground rounded-2xl rounded-tr-sm px-4 py-3"
                          : "bg-zinc-900 text-foreground rounded-2xl rounded-tl-sm px-4 py-3",
                      )}
                    >
                      {isUser ? (
                        messageText
                      ) : (
                        <MarkdownRenderer
                          content={messageText}
                          basePath={
                            locationId
                              ? `/dashboard/locations/${locationId}`
                              : undefined
                          }
                        />
                      )}
                    </div>

                    {/* Message Actions - Show on hover (side buttons) */}
                    <div
                      className={cn(
                        "absolute top-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity",
                        isUser ? "right-full mr-2" : "left-full ml-2",
                      )}
                    >
                      {/* Copy Button */}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 hover:bg-muted"
                        onClick={() => {
                          navigator.clipboard.writeText(
                            getMessageText(message),
                          );
                          toast.success("Copied to clipboard");
                        }}
                        title="Copy message"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>

                      {/* Regenerate Button for AI */}
                      {!isUser && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 hover:bg-muted"
                          onClick={() => {
                            toast.info("Regenerating response...");
                          }}
                          title="Regenerate response"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                        </Button>
                      )}

                      {/* User Message Actions */}
                      {isUser && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 hover:bg-muted"
                          onClick={() => {
                            setInput(getMessageText(message));
                            toast.info("Message copied to input");
                          }}
                          title="Edit message"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {/* Feedback buttons - Always visible under AI messages */}
                {!isUser && messageText && (
                  <div className="flex items-center gap-1 mt-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs text-muted-foreground hover:text-green-600 hover:bg-green-50"
                      onClick={async () => {
                        if (!chatId) {
                          toast.info("Thanks for your feedback!");
                          return;
                        }
                        try {
                          const { updateInteractionFeedbackAction } =
                            await import("@/app/actions/analytics");
                          await updateInteractionFeedbackAction({
                            chatId,
                            feedback: "thumbs_up",
                          });
                          toast.success("Thanks for your feedback!");
                        } catch {
                          toast.info("Thanks for your feedback!");
                        }
                      }}
                    >
                      <ThumbsUp className="h-3.5 w-3.5 mr-1" />
                      {t("helpful")}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs text-muted-foreground hover:text-red-600 hover:bg-red-50"
                      onClick={async () => {
                        if (!chatId) {
                          toast.info("Thanks for your feedback");
                          return;
                        }
                        try {
                          const { updateInteractionFeedbackAction } =
                            await import("@/app/actions/analytics");
                          await updateInteractionFeedbackAction({
                            chatId,
                            feedback: "thumbs_down",
                          });
                          toast.info("Thanks for your feedback");
                        } catch {
                          toast.info("Thanks for your feedback");
                        }
                      }}
                    >
                      <ThumbsDown className="h-3.5 w-3.5 mr-1" />
                      {t("not_helpful")}
                    </Button>
                  </div>
                )}

                {/* Reply Approval Card - Show when AI generates a review reply */}
                {isGeneratedReply && reviewId && dnaSettings && (
                  <div className="mt-2 w-full">
                    <ReplyApprovalCard
                      reviewId={reviewId}
                      replyText={messageText}
                      usedDNA={dnaSettings}
                      onApprove={async (reviewId, replyText) => {
                        try {
                          await executeReplyToReview({ reviewId, replyText });
                          toast.success(t("reply_posted_successfully"));
                        } catch (error) {
                          toast.error(t("error_posting_reply"));
                          throw error;
                        }
                      }}
                    />
                  </div>
                )}
              </div>

              {isUser && (
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className="bg-zinc-700">
                    <User className="h-4 w-4 text-white" />
                  </AvatarFallback>
                </Avatar>
              )}
            </div>
          );
        })}

        {/* Loading Indicator */}
        {isLoading && messages.length > 0 && <ChatLoading />}
      </div>

      {/* Upgrade Required Banner - Only show when there are messages (not on empty state which has its own CTA) */}
      {upgradeRequired && messages.length > 0 && (
        <div className="shrink-0 p-4 border-t border-amber-500/20 bg-gradient-to-r from-amber-500/10 to-orange-500/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5 text-amber-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-semibold text-white">
                Upgrade to unlock AI
              </h4>
              <p className="text-xs text-zinc-400">
                Get access to AI-powered replies, analysis, and more
              </p>
            </div>
            <Link href="/pricing">
              <Button
                size="sm"
                className="bg-amber-500 hover:bg-amber-600 text-white shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                Upgrade
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Input Area - Solid Bottom Section */}
      <div
        className={cn(
          "shrink-0 p-4 border-t border-white/5",
          messages.length === 0 &&
            !isLoading &&
            initialMessagesLoaded &&
            "hidden",
          upgradeRequired && "opacity-50 pointer-events-none",
        )}
      >
        <form onSubmit={handleSubmit} className="flex items-end gap-2">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={handleInputChange}
            placeholder={
              upgradeRequired ? "Upgrade to use AI..." : "Ask anything..."
            }
            disabled={isLoading || upgradeRequired}
            className="flex-1 min-h-[40px] max-h-[120px] bg-zinc-900/50 border-white/10 rounded-xl resize-none text-sm py-2.5 px-3"
            rows={1}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
          />
          <Button
            onClick={handleSubmit}
            disabled={isLoading || !input.trim() || upgradeRequired}
            size="icon"
            className="h-10 w-10 rounded-xl bg-primary shrink-0"
            type="button"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
        <p className="text-[10px] text-muted-foreground text-center mt-2">
          AI can make mistakes. Please check important info.
        </p>
      </div>

      {/* Approval Dialog */}
      {pendingApproval && (
        <ApprovalDialog
          open={!!pendingApproval}
          onOpenChange={(open) => !open && setPendingApproval(null)}
          action={pendingApproval.action}
          preview={pendingApproval.preview}
          data={pendingApproval.data}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      )}
    </div>
  );
}
