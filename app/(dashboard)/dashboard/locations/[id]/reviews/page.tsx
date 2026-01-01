"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  MessageSquare,
  Star,
  Clock,
  CheckCircle2,
  AlertCircle,
  ThumbsUp,
  ThumbsDown,
  Sparkles,
  Filter,
  Search,
  MoreHorizontal,
  Send,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import {
  SectionHeader,
  Card,
  StatCard,
  EmptyState,
  PageSkeleton,
} from "@/components/locations/shared";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// ============================================================================
// Types
// ============================================================================

interface Review {
  id: string;
  reviewerName: string;
  reviewerPhotoUrl?: string | null;
  starRating: number;
  comment: string | null;
  createTime: string;
  updateTime: string;
  reply?: {
    comment: string;
    updateTime: string;
  } | null;
}

interface ReviewsData {
  reviews: Review[];
  totalCount: number;
  averageRating: number;
  pendingCount: number;
  repliedCount: number;
}

// ============================================================================
// Star Rating Component
// ============================================================================

function StarRating({ rating, size = "sm" }: { rating: number; size?: "sm" | "md" }) {
  const sizeClasses = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={cn(
            sizeClasses,
            i < rating
              ? "text-amber-400 fill-amber-400"
              : "text-zinc-600"
          )}
        />
      ))}
    </div>
  );
}

// ============================================================================
// Review Card Component
// ============================================================================

function ReviewCard({
  review,
  onReply,
  onGenerateAI,
}: {
  review: Review;
  onReply: (reviewId: string, reply: string) => void;
  onGenerateAI: (reviewId: string) => void;
}) {
  const [isReplying, setIsReplying] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmitReply = async () => {
    if (!replyText.trim()) return;
    setIsSubmitting(true);
    await onReply(review.id, replyText);
    setIsSubmitting(false);
    setIsReplying(false);
    setReplyText("");
  };

  const hasReply = !!review.reply;
  const timeAgo = formatDistanceToNow(new Date(review.createTime), { addSuffix: true });

  return (
    <Card className={cn(!hasReply && "border-amber-500/20")}>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-sm font-medium text-white overflow-hidden">
              {review.reviewerPhotoUrl ? (
                <img
                  src={review.reviewerPhotoUrl}
                  alt={review.reviewerName}
                  className="w-full h-full object-cover"
                />
              ) : (
                review.reviewerName.charAt(0).toUpperCase()
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-white">{review.reviewerName}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <StarRating rating={review.starRating} />
                <span className="text-xs text-zinc-500">{timeAgo}</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {hasReply ? (
              <span className="text-xs text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-full flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Replied
              </span>
            ) : (
              <span className="text-xs text-amber-400 bg-amber-500/10 px-2 py-1 rounded-full flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Pending
              </span>
            )}
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-white/5 transition-colors">
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-zinc-900 border-zinc-800">
                <DropdownMenuItem
                  onClick={() => onGenerateAI(review.id)}
                  className="text-zinc-300 hover:text-white focus:text-white"
                >
                  <Sparkles className="h-4 w-4 mr-2 text-primary" />
                  Generate AI Reply
                </DropdownMenuItem>
                <DropdownMenuItem className="text-zinc-300 hover:text-white focus:text-white">
                  <ThumbsUp className="h-4 w-4 mr-2" />
                  Mark as Helpful
                </DropdownMenuItem>
                <DropdownMenuItem className="text-zinc-300 hover:text-white focus:text-white">
                  <ThumbsDown className="h-4 w-4 mr-2" />
                  Flag Review
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Review Content */}
        {review.comment && (
          <p className="text-sm text-zinc-300 leading-relaxed">
            {review.comment}
          </p>
        )}

        {/* Existing Reply */}
        {hasReply && (
          <div className="ml-4 pl-4 border-l-2 border-primary/30">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-medium text-primary">Your Reply</span>
              <span className="text-xs text-zinc-500">
                {formatDistanceToNow(new Date(review.reply!.updateTime), { addSuffix: true })}
              </span>
            </div>
            <p className="text-sm text-zinc-400">{review.reply!.comment}</p>
          </div>
        )}

        {/* Reply Input */}
        {!hasReply && !isReplying && (
          <div className="flex items-center gap-2 pt-2 border-t border-white/5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsReplying(true)}
              className="flex-1 border-white/10 text-zinc-400 hover:text-white hover:bg-white/5"
            >
              <MessageSquare className="h-4 w-4 mr-2" />
              Write Reply
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onGenerateAI(review.id)}
              className="border-primary/30 text-primary hover:bg-primary/10"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              AI Reply
            </Button>
          </div>
        )}

        {isReplying && (
          <div className="space-y-3 pt-2 border-t border-white/5">
            <textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write your reply..."
              rows={3}
              className="w-full px-3 py-2 text-sm bg-zinc-800/50 border border-white/10 rounded-lg text-white placeholder:text-zinc-500 focus:outline-none focus:border-primary/50 resize-none"
            />
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onGenerateAI(review.id)}
                className="text-primary hover:bg-primary/10"
              >
                <Sparkles className="h-4 w-4 mr-2" />
                Generate with AI
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsReplying(false);
                    setReplyText("");
                  }}
                  className="text-zinc-400 hover:text-white"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleSubmitReply}
                  disabled={!replyText.trim() || isSubmitting}
                  className="bg-primary text-black hover:bg-primary/90"
                >
                  {isSubmitting ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Send Reply
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export default function LocationReviewsPage() {
  const params = useParams();
  const locationId = params.id as string;

  const [reviewsData, setReviewsData] = useState<ReviewsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "replied">("all");

  // Fetch reviews
  useEffect(() => {
    async function fetchReviews() {
      try {
        const response = await fetch(`/api/locations/${locationId}/reviews`);
        if (!response.ok) throw new Error("Failed to fetch reviews");
        const data = await response.json();
        setReviewsData(data);
      } catch {
        // Use mock data for now
        setReviewsData({
          reviews: [],
          totalCount: 0,
          averageRating: 0,
          pendingCount: 0,
          repliedCount: 0,
        });
      } finally {
        setIsLoading(false);
      }
    }
    fetchReviews();
  }, [locationId]);

  const handleReply = async (reviewId: string, reply: string) => {
    try {
      const response = await fetch(`/api/locations/${locationId}/reviews/${reviewId}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reply }),
      });
      if (!response.ok) throw new Error("Failed to post reply");
      toast.success("Reply posted successfully!");
      // Refresh reviews
    } catch {
      toast.error("Failed to post reply");
    }
  };

  const handleGenerateAI = async (reviewId: string) => {
    toast.info("Generating AI reply...");
    // TODO: Implement AI reply generation
  };

  if (isLoading) return <PageSkeleton />;

  const filteredReviews = reviewsData?.reviews.filter((review) => {
    if (filter === "pending" && review.reply) return false;
    if (filter === "replied" && !review.reply) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        review.reviewerName.toLowerCase().includes(query) ||
        review.comment?.toLowerCase().includes(query)
      );
    }
    return true;
  }) || [];

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      {/* ═══════════════════════════════════════════════════════
          STATS ROW
      ═══════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={MessageSquare}
          label="Total Reviews"
          value={reviewsData?.totalCount ?? 0}
          color="default"
        />
        <StatCard
          icon={Star}
          label="Average Rating"
          value={reviewsData?.averageRating ? reviewsData.averageRating.toFixed(1) : "—"}
          color="primary"
        />
        <StatCard
          icon={Clock}
          label="Pending"
          value={reviewsData?.pendingCount ?? 0}
          color={reviewsData?.pendingCount ? "warning" : "success"}
        />
        <StatCard
          icon={CheckCircle2}
          label="Replied"
          value={reviewsData?.repliedCount ?? 0}
          color="success"
        />
      </div>

      {/* ═══════════════════════════════════════════════════════
          FILTERS & SEARCH
      ═══════════════════════════════════════════════════════ */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <Input
            type="search"
            placeholder="Search reviews..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-zinc-900/50 border-white/10 text-white placeholder:text-zinc-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={filter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("all")}
            className={cn(
              filter === "all"
                ? "bg-primary text-black"
                : "border-white/10 text-zinc-400 hover:text-white"
            )}
          >
            All
          </Button>
          <Button
            variant={filter === "pending" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("pending")}
            className={cn(
              filter === "pending"
                ? "bg-amber-500 text-black"
                : "border-white/10 text-zinc-400 hover:text-white"
            )}
          >
            Pending
          </Button>
          <Button
            variant={filter === "replied" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("replied")}
            className={cn(
              filter === "replied"
                ? "bg-emerald-500 text-black"
                : "border-white/10 text-zinc-400 hover:text-white"
            )}
          >
            Replied
          </Button>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════
          REVIEWS LIST
      ═══════════════════════════════════════════════════════ */}
      <section>
        {filteredReviews.length > 0 ? (
          <div className="space-y-4">
            {filteredReviews.map((review) => (
              <ReviewCard
                key={review.id}
                review={review}
                onReply={handleReply}
                onGenerateAI={handleGenerateAI}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={MessageSquare}
            title="No Reviews Yet"
            description="When customers leave reviews, they'll appear here. You can respond to them and generate AI replies."
          />
        )}
      </section>
    </div>
  );
}
