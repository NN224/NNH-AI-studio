"use client";

import { useTransition, useState } from "react";
import {
  RefreshCw,
  MessageSquare,
  AlertCircle,
  Send,
  MapPin,
  Calendar,
  MessageCircle,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { StarRating } from "@/components/ui/star-rating";
import {
  fetchAndSyncReviewsAction,
  replyToReviewAction,
} from "@/app/actions/reviews";
import { signInWithGoogleAction } from "@/app/actions/auth";
import { generateAIResponseAction } from "@/app/actions/ai-reply";

interface Review {
  id: string;
  googleReviewId: string;
  reviewerName: string;
  reviewerPhotoUrl: string | null;
  starRating: number;
  comment: string | null;
  reply: string | null;
  isReplied: boolean | null;
  reviewDate: Date;
  locationId: string;
  locationName: string;
}

interface Location {
  id: string;
  locationName: string;
}

interface ReviewsClientProps {
  initialReviews: Review[];
  locations: Location[];
  hasGoogleAccount: boolean;
  hasLocations: boolean;
  error?: string;
}

function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function EmptyState({
  hasGoogleAccount,
  hasLocations,
  onConnect,
  isPending,
}: {
  hasGoogleAccount: boolean;
  hasLocations: boolean;
  onConnect: () => void;
  isPending: boolean;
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
        <Button onClick={onConnect} disabled={isPending} className="mt-6 gap-2">
          Connect Google Business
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
        Select a location above and sync to fetch reviews from Google.
      </p>
    </div>
  );
}

function ReviewCard({
  review,
  onReply,
}: {
  review: Review;
  onReply: (review: Review) => void;
}) {
  const initials = review.reviewerName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage
                src={review.reviewerPhotoUrl ?? undefined}
                alt={review.reviewerName}
              />
              <AvatarFallback className="bg-muted text-muted-foreground">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">{review.reviewerName}</p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Calendar className="h-3 w-3" />
                {formatDate(review.reviewDate)}
              </div>
            </div>
          </div>
          <StarRating rating={review.starRating} size="sm" />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Location Badge */}
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3 w-3 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">
            {review.locationName}
          </span>
        </div>

        {/* Review Comment */}
        {review.comment ? (
          <p className="text-sm leading-relaxed text-foreground">
            {review.comment}
          </p>
        ) : (
          <p className="text-sm italic text-muted-foreground">
            No comment provided
          </p>
        )}

        {/* Admin Reply */}
        {review.reply && (
          <div className="rounded-lg border border-border bg-muted/30 p-3">
            <div className="mb-2 flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">
                Your Reply
              </span>
            </div>
            <p className="text-sm text-foreground">{review.reply}</p>
          </div>
        )}
      </CardContent>

      <CardFooter className="border-t pt-4">
        {review.isReplied ? (
          <Badge
            variant="outline"
            className="border-green-500/50 text-green-600 dark:text-green-400"
          >
            Replied
          </Badge>
        ) : (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onReply(review)}
            className="gap-2"
          >
            <Send className="h-4 w-4" />
            Reply
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}

export function ReviewsClient({
  initialReviews,
  locations,
  hasGoogleAccount,
  hasLocations,
  error: initialError,
}: ReviewsClientProps) {
  const [isPending, startTransition] = useTransition();
  const [reviews] = useState<Review[]>(initialReviews);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Sync state
  const [selectedLocationId, setSelectedLocationId] = useState<string>("");
  const [isSyncing, setIsSyncing] = useState(false);

  // Reply dialog state
  const [replyDialogOpen, setReplyDialogOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [replyText, setReplyText] = useState("");
  const [isReplying, setIsReplying] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  // AI generation state
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  const handleConnect = () => {
    startTransition(async () => {
      await signInWithGoogleAction();
    });
  };

  const handleSync = async () => {
    if (!selectedLocationId) {
      setError("Please select a location to sync.");
      return;
    }

    setError(null);
    setSuccessMessage(null);
    setIsSyncing(true);

    try {
      const result = await fetchAndSyncReviewsAction(selectedLocationId);

      if (!result.success) {
        setError(result.error ?? "Failed to sync reviews");
      } else {
        setSuccessMessage(
          result.syncedCount
            ? `Successfully synced ${result.syncedCount} review${result.syncedCount > 1 ? "s" : ""}`
            : "Sync complete. No reviews found."
        );
        window.location.reload();
      }
    } catch {
      setError("Failed to sync reviews. Please try again.");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleOpenReplyDialog = (review: Review) => {
    setSelectedReview(review);
    setReplyText(review.reply ?? "");
    setReplyError(null);
    setReplyDialogOpen(true);
  };

  const handleSubmitReply = async () => {
    if (!selectedReview || !replyText.trim()) {
      setReplyError("Please enter a reply.");
      return;
    }

    setReplyError(null);
    setIsReplying(true);

    try {
      const result = await replyToReviewAction(selectedReview.id, replyText);

      if (!result.success) {
        setReplyError(result.error ?? "Failed to post reply");
      } else {
        setReplyDialogOpen(false);
        setSuccessMessage("Reply posted successfully!");
        window.location.reload();
      }
    } catch {
      setReplyError("Failed to post reply. Please try again.");
    } finally {
      setIsReplying(false);
    }
  };

  const handleGenerateAIReply = async () => {
    if (!selectedReview) return;

    setReplyError(null);
    setIsGeneratingAI(true);

    try {
      const result = await generateAIResponseAction(
        selectedReview.reviewerName,
        selectedReview.comment,
        selectedReview.starRating,
        selectedReview.locationName
      );

      if (!result.success) {
        setReplyError(result.error ?? "Failed to generate AI response");
      } else if (result.reply) {
        setReplyText(result.reply);
      }
    } catch {
      setReplyError("Failed to generate AI response. Please try again.");
    } finally {
      setIsGeneratingAI(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reviews</h1>
          <p className="text-sm text-muted-foreground">
            Manage and respond to your customer reviews
          </p>
        </div>
      </div>

      {/* Sync Controls */}
      {hasGoogleAccount && hasLocations && locations.length > 0 && (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Select
              value={selectedLocationId}
              onValueChange={setSelectedLocationId}
            >
              <SelectTrigger className="w-full sm:max-w-xs">
                <SelectValue placeholder="Select a location to sync" />
              </SelectTrigger>
              <SelectContent>
                {locations.map((location) => (
                  <SelectItem key={location.id} value={location.id}>
                    {location.locationName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={handleSync}
            disabled={isSyncing || !selectedLocationId}
            variant="outline"
            className="gap-2"
          >
            <RefreshCw className={cn("h-4 w-4", isSyncing && "animate-spin")} />
            {isSyncing ? "Syncing..." : "Sync Reviews"}
          </Button>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="flex items-center gap-3 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* Success Message */}
      {successMessage && (
        <div className="flex items-center gap-3 rounded-lg border border-green-500/50 bg-green-500/10 p-4 text-sm text-green-700 dark:text-green-400">
          <MessageSquare className="h-5 w-5 shrink-0" />
          <p>{successMessage}</p>
        </div>
      )}

      {/* Content */}
      {reviews.length === 0 ? (
        <EmptyState
          hasGoogleAccount={hasGoogleAccount}
          hasLocations={hasLocations}
          onConnect={handleConnect}
          isPending={isPending}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {reviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              onReply={handleOpenReplyDialog}
            />
          ))}
        </div>
      )}

      {/* Reply Dialog */}
      <Dialog open={replyDialogOpen} onOpenChange={setReplyDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reply to Review</DialogTitle>
            <DialogDescription>
              {selectedReview && (
                <span>
                  Responding to {selectedReview.reviewerName}&apos;s review
                </span>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Original Review Preview */}
            {selectedReview && (
              <div className="rounded-lg bg-muted/50 p-3">
                <div className="mb-2 flex items-center gap-2">
                  <StarRating rating={selectedReview.starRating} size="sm" />
                </div>
                <p className="text-sm text-muted-foreground">
                  {selectedReview.comment || "No comment"}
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

            {/* Reply Error */}
            {replyError && (
              <div className="flex items-center gap-2 text-sm text-destructive">
                <AlertCircle className="h-4 w-4" />
                {replyError}
              </div>
            )}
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
                <>
                  <Send className="h-4 w-4" />
                  Post Reply
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
