"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  MessageSquare,
  Star,
  Clock,
  CheckCircle2,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  StatCard,
  EmptyState,
  PageSkeleton,
} from "@/components/locations/shared";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ReviewCardNew } from "@/components/reviews/review-card-new";
import { AIReplyDialog } from "@/components/reviews/ai-reply-dialog";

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
// Main Component
// ============================================================================

export default function LocationReviewsPage() {
  const params = useParams();
  const locationId = params.id as string;

  const [reviewsData, setReviewsData] = useState<ReviewsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "replied">("all");
  const [aiReplyDialogOpen, setAiReplyDialogOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<{
    id: string;
    locationId: string;
    reviewerName: string;
    starRating: number;
    comment: string | null;
  } | null>(null);
  const [existingReply, setExistingReply] = useState<string | null>(null);

  // Fetch reviews
  useEffect(() => {
    async function fetchReviews() {
      try {
        const response = await fetch(`/api/locations/${locationId}/reviews`);
        if (!response.ok) throw new Error("Failed to fetch reviews");
        const data = await response.json();
        setReviewsData(data);
      } catch {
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

  const handleGenerateAI = (review: Review) => {
    setSelectedReview({
      id: review.id,
      locationId: locationId,
      reviewerName: review.reviewerName,
      starRating: review.starRating,
      comment: review.comment,
    });
    setExistingReply(null);
    setAiReplyDialogOpen(true);
  };

  const handleEditReply = (review: Review) => {
    setSelectedReview({
      id: review.id,
      locationId: locationId,
      reviewerName: review.reviewerName,
      starRating: review.starRating,
      comment: review.comment,
    });
    setExistingReply(review.reply?.comment ?? null);
    setAiReplyDialogOpen(true);
  };

  const handleReplySuccess = () => {
    toast.success("Reply posted successfully!");
    // Refresh reviews
    setIsLoading(true);
    fetch(`/api/locations/${locationId}/reviews`)
      .then((res) => res.json())
      .then((data) => setReviewsData(data))
      .finally(() => setIsLoading(false));
  };

  if (isLoading) return <PageSkeleton />;

  const filteredReviews =
    reviewsData?.reviews.filter((review) => {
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
          value={
            reviewsData?.averageRating
              ? reviewsData.averageRating.toFixed(1)
              : "—"
          }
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
          AI Reply Dialog
      ═══════════════════════════════════════════════════════ */}
      {selectedReview && (
        <AIReplyDialog
          open={aiReplyDialogOpen}
          onOpenChange={setAiReplyDialogOpen}
          review={selectedReview}
          locationName="Your Business"
          locationId={locationId}
          existingReply={existingReply}
          onSuccess={handleReplySuccess}
        />
      )}

      {/* ═══════════════════════════════════════════════════════
          REVIEWS LIST
      ═══════════════════════════════════════════════════════ */}
      <section>
        {filteredReviews.length > 0 ? (
          <div className="space-y-4">
            {filteredReviews.map((review) => (
              <ReviewCardNew
                key={review.id}
                review={{
                  id: review.id,
                  locationId: locationId,
                  reviewerName: review.reviewerName,
                  reviewerPhotoUrl: review.reviewerPhotoUrl ?? null,
                  starRating: review.starRating,
                  comment: review.comment,
                  reply: review.reply?.comment ?? null,
                  isReplied: !!review.reply,
                  reviewDate: new Date(review.createTime),
                }}
                onGenerateAIReply={() => handleGenerateAI(review)}
                onWriteReply={() => handleGenerateAI(review)}
                onEditReply={() => handleEditReply(review)}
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
