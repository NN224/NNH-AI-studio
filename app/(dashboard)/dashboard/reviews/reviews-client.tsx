"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ReviewStats } from "@/components/reviews/review-stats";
import { ReviewFilters } from "@/components/reviews/review-filters";
import { ReviewCardNew } from "@/components/reviews/review-card-new";
import { ReviewPagination } from "@/components/reviews/review-pagination";
import { AutoReplySettings } from "@/components/reviews/auto-reply-settings";
import { AIReplyDialog } from "@/components/reviews/ai-reply-dialog";
import { toast } from "sonner";
import type { PaginatedReviewsResult } from "@/app/actions/reviews";

interface ReviewsClientProps {
  initialReviews: PaginatedReviewsResult["reviews"];
  initialPagination: PaginatedReviewsResult["pagination"];
  initialStats: {
    totalReviews: number;
    averageRating: number;
    repliedPercentage: number;
    pendingCount: number;
    negativeCount: number;
  };
  locations: Array<{ id: string; name: string }>;
  selectedLocationId?: string;
}

export function ReviewsClient({
  initialReviews,
  initialPagination,
  initialStats,
  locations,
  selectedLocationId: initialLocationId,
}: ReviewsClientProps) {
  const router = useRouter();
  const [selectedLocation, setSelectedLocation] = useState<string>(
    initialLocationId || "all"
  );
  const [activeTab, setActiveTab] = useState<
    "all" | "pending" | "replied" | "negative"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiReplyDialogOpen, setAiReplyDialogOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<{
    id: string;
    reviewerName: string;
    starRating: number;
    comment: string | null;
  } | null>(null);

  // Auto-reply settings (will be fetched from location settings in real implementation)
  const [autoReplySettings, setAutoReplySettings] = useState({
    enabled: false,
    rules: {
      fiveStar: {
        action: "auto" as const,
        tone: "grateful" as const,
        delay: "immediate" as const,
      },
      fourStar: {
        action: "auto" as const,
        tone: "professional" as const,
        delay: "1h" as const,
      },
      threeStar: {
        action: "manual" as const,
        notify: true,
      },
      negative: {
        action: "manual" as const,
        notifyEmail: true,
      },
    },
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    router.refresh();
    // Small delay for UX
    setTimeout(() => {
      setIsRefreshing(false);
      toast.success("Reviews refreshed successfully!");
    }, 1000);
  };

  const handleGenerateAIReply = (review: {
    id: string;
    reviewerName: string;
    starRating: number;
    comment: string | null;
  }) => {
    setSelectedReview(review);
    setAiReplyDialogOpen(true);
  };

  const handleWriteReply = (review: {
    id: string;
    reviewerName: string;
    starRating: number;
    comment: string | null;
  }) => {
    setSelectedReview(review);
    setAiReplyDialogOpen(true);
  };

  const handleReplySuccess = () => {
    // Refresh page to get updated data
    router.refresh();
    toast.success("Reply posted successfully!");
  };

  const handleTabChange = (tab: "all" | "pending" | "replied" | "negative") => {
    setActiveTab(tab);
    // Navigate with new filters
    const params = new URLSearchParams();
    if (selectedLocation !== "all") params.set("locationId", selectedLocation);
    if (tab !== "all") params.set("status", tab);
    if (searchQuery) params.set("search", searchQuery);
    router.push(`/dashboard/reviews?${params.toString()}`);
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    // Navigate with search query
    const params = new URLSearchParams();
    if (selectedLocation !== "all") params.set("locationId", selectedLocation);
    if (activeTab !== "all") params.set("status", activeTab);
    if (query) params.set("search", query);
    router.push(`/dashboard/reviews?${params.toString()}`);
  };

  const handleLocationChange = (locationId: string) => {
    setSelectedLocation(locationId);
    // Navigate with new location
    const params = new URLSearchParams();
    if (locationId !== "all") params.set("locationId", locationId);
    if (activeTab !== "all") params.set("status", activeTab);
    if (searchQuery) params.set("search", searchQuery);
    router.push(`/dashboard/reviews?${params.toString()}`);
  };

  const handlePageChange = (page: number) => {
    // Navigate with new page
    const params = new URLSearchParams();
    if (selectedLocation !== "all") params.set("locationId", selectedLocation);
    if (activeTab !== "all") params.set("status", activeTab);
    if (searchQuery) params.set("search", searchQuery);
    params.set("page", page.toString());
    router.push(`/dashboard/reviews?${params.toString()}`);
  };

  const handleAutoReplyToggle = () => {
    if (autoReplySettings.enabled) {
      // If turning off, just toggle
      setAutoReplySettings((prev) => ({ ...prev, enabled: false }));
      toast.info("Auto-reply disabled");
    } else {
      // If turning on, open settings drawer
      setSettingsOpen(true);
    }
  };

  const handleSaveSettings = (settings: typeof autoReplySettings) => {
    setAutoReplySettings(settings);
    toast.success(
      settings.enabled ? "Auto-reply enabled successfully!" : "Auto-reply disabled"
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reviews</h1>
          <p className="text-muted-foreground mt-1">
            Manage and respond to customer reviews
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Location Selector */}
          <Select value={selectedLocation} onValueChange={handleLocationChange}>
            <SelectTrigger className="w-full sm:w-[200px]">
              <MapPin className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Select location" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Locations</SelectItem>
              {locations.map((location) => (
                <SelectItem key={location.id} value={location.id}>
                  {location.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Refresh Button */}
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="gap-2"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats Bar */}
      <ReviewStats
        totalReviews={initialStats.totalReviews}
        averageRating={initialStats.averageRating}
        repliedPercentage={initialStats.repliedPercentage}
        pendingCount={initialStats.pendingCount}
      />

      {/* Filters */}
      <ReviewFilters
        activeTab={activeTab}
        onTabChange={handleTabChange}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        autoReplyEnabled={autoReplySettings.enabled}
        onAutoReplyToggle={handleAutoReplyToggle}
        counts={{
          all: initialStats.totalReviews,
          pending: initialStats.pendingCount,
          replied: initialStats.totalReviews - initialStats.pendingCount,
          negative: initialStats.negativeCount,
        }}
      />

      {/* Auto-Reply Settings Drawer */}
      <AutoReplySettings
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        initialSettings={autoReplySettings}
        onSave={handleSaveSettings}
      />

      {/* AI Reply Dialog */}
      {selectedReview && (
        <AIReplyDialog
          open={aiReplyDialogOpen}
          onOpenChange={setAiReplyDialogOpen}
          review={selectedReview}
          locationName={
            locations.find((loc) => loc.id === selectedLocation)?.name ||
            "Your Business"
          }
          onSuccess={handleReplySuccess}
        />
      )}

      {/* Review List */}
      <div className="space-y-4">
        {initialReviews.length > 0 ? (
          <>
            <div className="grid gap-4">
              {initialReviews.map((review) => (
                <ReviewCardNew
                  key={review.id}
                  review={{
                    id: review.id,
                    reviewerName: review.reviewerName,
                    reviewerPhotoUrl: review.reviewerPhotoUrl,
                    starRating: review.starRating,
                    comment: review.comment,
                    reply: review.reply,
                    isReplied: review.isReplied ?? false,
                    reviewDate: review.reviewDate,
                  }}
                  locationName={review.locationName}
                  onGenerateAIReply={handleGenerateAIReply}
                  onWriteReply={handleWriteReply}
                />
              ))}
            </div>

            {/* Pagination */}
            {initialPagination.totalPages > 1 && (
              <ReviewPagination
                currentPage={initialPagination.page}
                totalPages={initialPagination.totalPages}
                onPageChange={handlePageChange}
                totalItems={initialPagination.total}
                itemsPerPage={initialPagination.limit}
              />
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="rounded-full bg-muted p-6 mb-4">
              <MapPin className="h-12 w-12 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No reviews found</h3>
            <p className="text-muted-foreground max-w-sm">
              {searchQuery
                ? "Try adjusting your search or filters"
                : "No reviews match the selected criteria"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
