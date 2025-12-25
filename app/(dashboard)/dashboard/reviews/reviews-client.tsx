"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  RefreshCw,
  MessageSquare,
  MapPin,
  Settings,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { ReviewsDataTable, type ReviewTableRow } from "@/components/reviews/table";
import {
  fetchAndSyncReviewsAction,
  replyToReviewAction,
} from "@/app/actions/reviews";
import { generateAIResponseAction } from "@/app/actions/ai-reply";

interface Location {
  id: string;
  locationName: string;
}

interface ReviewsClientProps {
  initialReviews: ReviewTableRow[];
  locations: Location[];
  hasGoogleAccount: boolean;
  hasLocations: boolean;
  error?: string;
}

function EmptyState({
  hasGoogleAccount,
  hasLocations,
}: {
  hasGoogleAccount: boolean;
  hasLocations: boolean;
}) {
  if (!hasGoogleAccount) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/10 p-12 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <MessageSquare className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="mt-4 text-lg font-semibold">Connect Google Business</h3>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Connect your Google Business Profile to manage your reviews.
        </p>
        <Button asChild className="mt-6 gap-2">
          <a href="/dashboard/settings?tab=integrations">
            <Settings className="h-4 w-4" />
            Go to Settings
          </a>
        </Button>
      </div>
    );
  }

  if (!hasLocations) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/10 p-12 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <MapPin className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="mt-4 text-lg font-semibold">No Locations Found</h3>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Sync your locations first before you can view and manage reviews.
        </p>
        <Button asChild className="mt-6">
          <a href="/dashboard/locations">Go to Locations</a>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/10 p-12 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
        <MessageSquare className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="mt-4 text-lg font-semibold">No Reviews Yet</h3>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        Select a location and sync to fetch reviews from Google.
      </p>
    </div>
  );
}

export function ReviewsClient({
  initialReviews,
  locations,
  hasGoogleAccount,
  hasLocations,
  error: initialError,
}: ReviewsClientProps) {
  const router = useRouter();

  // Sync state
  const [selectedLocationId, setSelectedLocationId] = useState<string>("all");
  const [isSyncing, setIsSyncing] = useState(false);

  // Reply dialog state
  const [replyDialogOpen, setReplyDialogOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<ReviewTableRow | null>(null);
  const [replyText, setReplyText] = useState("");
  const [isReplying, setIsReplying] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  // Show initial error
  if (initialError) {
    toast.error(initialError);
  }

  // Stats
  const stats = useMemo(() => {
    const total = initialReviews.length;
    const replied = initialReviews.filter((r) => r.isReplied).length;
    const pending = total - replied;
    const avgRating =
      total > 0
        ? (initialReviews.reduce((sum, r) => sum + r.starRating, 0) / total).toFixed(1)
        : "0";
    return { total, replied, pending, avgRating };
  }, [initialReviews]);

  const handleSync = async () => {
    if (selectedLocationId === "all") {
      toast.error("Please select a location to sync");
      return;
    }

    setIsSyncing(true);
    try {
      const result = await fetchAndSyncReviewsAction(selectedLocationId);
      if (!result.success) {
        toast.error(result.error ?? "Failed to sync reviews");
      } else {
        toast.success(
          result.syncedCount
            ? `Synced ${result.syncedCount} review${result.syncedCount > 1 ? "s" : ""}`
            : "Sync complete"
        );
        router.refresh();
      }
    } catch {
      toast.error("Failed to sync reviews");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleOpenReplyDialog = (review: ReviewTableRow) => {
    setSelectedReview(review);
    setReplyText(review.reply ?? "");
    setReplyDialogOpen(true);
  };

  const handleSubmitReply = async () => {
    if (!selectedReview || !replyText.trim()) {
      toast.error("Please enter a reply");
      return;
    }

    setIsReplying(true);
    try {
      const result = await replyToReviewAction(selectedReview.id, replyText);
      if (!result.success) {
        toast.error(result.error ?? "Failed to post reply");
      } else {
        toast.success("Reply posted successfully!");
        setReplyDialogOpen(false);
        router.refresh();
      }
    } catch {
      toast.error("Failed to post reply");
    } finally {
      setIsReplying(false);
    }
  };

  const handleGenerateAIReply = async () => {
    if (!selectedReview) return;

    setIsGeneratingAI(true);
    try {
      const result = await generateAIResponseAction(
        selectedReview.reviewerName,
        selectedReview.comment,
        selectedReview.starRating,
        selectedReview.locationName
      );
      if (!result.success) {
        toast.error(result.error ?? "Failed to generate AI response");
      } else if (result.reply) {
        setReplyText(result.reply);
        toast.success("AI response generated!");
      }
    } catch {
      toast.error("Failed to generate AI response");
    } finally {
      setIsGeneratingAI(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reviews Management</h1>
          <p className="text-sm text-muted-foreground">
            {stats.total} total • {stats.avgRating} avg rating • {stats.pending} pending
          </p>
        </div>

        {/* Sync Controls */}
        {hasGoogleAccount && hasLocations && locations.length > 0 && (
          <div className="flex items-center gap-3">
            <Select value={selectedLocationId} onValueChange={setSelectedLocationId}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Select location" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Select location</SelectItem>
                {locations.map((location) => (
                  <SelectItem key={location.id} value={location.id}>
                    {location.locationName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              onClick={handleSync}
              disabled={isSyncing || selectedLocationId === "all"}
              className="gap-2"
            >
              <RefreshCw className={cn("h-4 w-4", isSyncing && "animate-spin")} />
              {isSyncing ? "Syncing..." : "Sync"}
            </Button>
          </div>
        )}
      </div>

      {/* Content */}
      {initialReviews.length === 0 ? (
        <EmptyState hasGoogleAccount={hasGoogleAccount} hasLocations={hasLocations} />
      ) : (
        <ReviewsDataTable
          data={initialReviews}
          locations={locations}
          onReply={handleOpenReplyDialog}
        />
      )}

      {/* Reply Dialog */}
      <Dialog open={replyDialogOpen} onOpenChange={setReplyDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Reply to Review</DialogTitle>
            <DialogDescription>
              {selectedReview && (
                <>Responding to {selectedReview.reviewerName}&apos;s review</>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Original Review Preview */}
            {selectedReview && (
              <div className="rounded-lg bg-muted/50 p-4">
                <div className="mb-2 flex items-center gap-2">
                  <div className="flex">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span
                        key={i}
                        className={
                          i < selectedReview.starRating
                            ? "text-yellow-400"
                            : "text-muted"
                        }
                      >
                        ★
                      </span>
                    ))}
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  {selectedReview.comment || "No comment provided"}
                </p>
              </div>
            )}

            {/* Reply Input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="reply" className="text-sm font-medium">
                  Your Reply
                </label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleGenerateAIReply}
                  disabled={isGeneratingAI || isReplying}
                  className="gap-2"
                >
                  {isGeneratingAI ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-3.5 w-3.5" />
                      AI Suggest
                    </>
                  )}
                </Button>
              </div>
              <Textarea
                id="reply"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write your response or use AI to generate one..."
                className="min-h-[120px] resize-none"
                maxLength={4096}
              />
              <p className="text-xs text-muted-foreground">
                {replyText.length}/4096 characters
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReplyDialogOpen(false)}
              disabled={isReplying}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmitReply}
              disabled={isReplying || !replyText.trim()}
              className="gap-2"
            >
              {isReplying ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Posting...
                </>
              ) : (
                "Post Reply"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
