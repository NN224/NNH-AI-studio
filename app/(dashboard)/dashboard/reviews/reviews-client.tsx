"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { MapPin } from "lucide-react";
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
import {
  AutoReplySettings,
  type AutoReplySettingsFormValues,
} from "@/components/reviews/auto-reply-settings";
import { AIReplyDialog } from "@/components/reviews/ai-reply-dialog";
import { toast } from "sonner";
import type { PaginatedReviewsResult } from "@/app/actions/reviews";
import {
  getLocationSettingsAction,
  saveLocationSettingsAction,
  toggleAutoReplyAction,
} from "@/app/actions/location-settings";
import type { LocationSettings } from "@/lib/db/schema";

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
  initialSettings?: LocationSettings | null;
}

// Default settings when no location is selected or no settings exist
const defaultAutoReplySettings: AutoReplySettingsFormValues = {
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
};

const normalizeAutoReplySettings = (
  settings?: LocationSettings | null
): AutoReplySettingsFormValues => {
  const source = settings?.autoReply;

  return {
    enabled: source?.enabled ?? defaultAutoReplySettings.enabled,
    rules: {
      fiveStar: {
        action: source?.rules.fiveStar.action ?? defaultAutoReplySettings.rules.fiveStar.action,
        tone: source?.rules.fiveStar.tone ?? defaultAutoReplySettings.rules.fiveStar.tone,
        delay: source?.rules.fiveStar.delay ?? defaultAutoReplySettings.rules.fiveStar.delay,
      },
      fourStar: {
        action: source?.rules.fourStar.action ?? defaultAutoReplySettings.rules.fourStar.action,
        tone: source?.rules.fourStar.tone ?? defaultAutoReplySettings.rules.fourStar.tone,
        delay: source?.rules.fourStar.delay ?? defaultAutoReplySettings.rules.fourStar.delay,
      },
      threeStar: {
        action: source?.rules.threeStar.action ?? defaultAutoReplySettings.rules.threeStar.action,
        notify: source?.rules.threeStar.notify ?? defaultAutoReplySettings.rules.threeStar.notify,
      },
      negative: {
        action: source?.rules.negative.action ?? defaultAutoReplySettings.rules.negative.action,
        notifyEmail: source?.rules.negative.notifyEmail ?? defaultAutoReplySettings.rules.negative.notifyEmail,
      },
    },
  };
};

export function ReviewsClient({
  initialReviews,
  initialPagination,
  initialStats,
  locations,
  selectedLocationId: initialLocationId,
  initialSettings,
}: ReviewsClientProps) {
  const router = useRouter();
  
  // إذا عنده location واحد بس، نختاره تلقائياً
  const defaultLocationId = initialLocationId || (locations.length === 1 ? locations[0].id : "all");
  
  const [selectedLocation, setSelectedLocation] = useState<string>(defaultLocationId);
  const [activeTab, setActiveTab] = useState<
    "all" | "pending" | "replied" | "negative"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiReplyDialogOpen, setAiReplyDialogOpen] = useState(false);
  const [isLoadingSettings, setIsLoadingSettings] = useState(false);
  const [selectedReview, setSelectedReview] = useState<{
    id: string;
    locationId: string;
    reviewerName: string;
    starRating: number;
    comment: string | null;
  } | null>(null);
  const [existingReply, setExistingReply] = useState<string | null>(null);

  // Auto-reply settings - initialized from server or default
  const [autoReplySettings, setAutoReplySettings] = useState<AutoReplySettingsFormValues>(
    normalizeAutoReplySettings(initialSettings)
  );

  // Track the location we loaded settings for to avoid re-fetching
  const loadedLocationRef = useRef<string>(defaultLocationId);

  // Load settings when location changes (only if different from loaded)
  useEffect(() => {
    // Skip if we already have settings for this location
    if (selectedLocation === loadedLocationRef.current) {
      return;
    }

    // Handle "all" selection
    if (selectedLocation === "all") {
      setAutoReplySettings(defaultAutoReplySettings);
      loadedLocationRef.current = "all";
      return;
    }

    async function loadSettings() {
      setIsLoadingSettings(true);
      try {
        const result = await getLocationSettingsAction(selectedLocation);
        if (result.success && result.settings) {
          setAutoReplySettings(normalizeAutoReplySettings(result.settings));
        } else {
          setAutoReplySettings(defaultAutoReplySettings);
        }
        loadedLocationRef.current = selectedLocation;
      } catch (error) {
        console.error("Failed to load settings:", error);
        setAutoReplySettings(defaultAutoReplySettings);
        loadedLocationRef.current = selectedLocation;
      } finally {
        setIsLoadingSettings(false);
      }
    }

    loadSettings();
  }, [selectedLocation]);

  const handleGenerateAIReply = (review: {
    id: string;
    locationId: string;
    reviewerName: string;
    starRating: number;
    comment: string | null;
  }) => {
    setSelectedReview(review);
    setExistingReply(null);
    setAiReplyDialogOpen(true);
  };

  const handleWriteReply = (review: {
    id: string;
    locationId: string;
    reviewerName: string;
    starRating: number;
    comment: string | null;
  }) => {
    setSelectedReview(review);
    setExistingReply(null);
    setAiReplyDialogOpen(true);
  };

  const handleEditReply = (review: {
    id: string;
    locationId: string;
    reviewerName: string;
    starRating: number;
    comment: string | null;
    reply: string | null;
  }) => {
    setSelectedReview({
      id: review.id,
      locationId: review.locationId,
      reviewerName: review.reviewerName,
      starRating: review.starRating,
      comment: review.comment,
    });
    setExistingReply(review.reply);
    setAiReplyDialogOpen(true);
  };

  const handleReplySuccess = () => {
    router.refresh();
    toast.success("Reply posted successfully!");
  };

  const handleTabChange = (tab: "all" | "pending" | "replied" | "negative") => {
    setActiveTab(tab);
    const params = new URLSearchParams();
    if (selectedLocation !== "all") params.set("locationId", selectedLocation);
    if (tab !== "all") params.set("status", tab);
    if (searchQuery) params.set("search", searchQuery);
    router.push(`/dashboard/reviews?${params.toString()}`);
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    const params = new URLSearchParams();
    if (selectedLocation !== "all") params.set("locationId", selectedLocation);
    if (activeTab !== "all") params.set("status", activeTab);
    if (query) params.set("search", query);
    router.push(`/dashboard/reviews?${params.toString()}`);
  };

  const handleLocationChange = (locationId: string) => {
    setSelectedLocation(locationId);
    const params = new URLSearchParams();
    if (locationId !== "all") params.set("locationId", locationId);
    if (activeTab !== "all") params.set("status", activeTab);
    if (searchQuery) params.set("search", searchQuery);
    router.replace(`/dashboard/reviews?${params.toString()}`, { scroll: false });
  };

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams();
    if (selectedLocation !== "all") params.set("locationId", selectedLocation);
    if (activeTab !== "all") params.set("status", activeTab);
    if (searchQuery) params.set("search", searchQuery);
    params.set("page", page.toString());
    router.push(`/dashboard/reviews?${params.toString()}`);
  };

  const handleAutoReplyToggle = async () => {
    // Must select a specific location to configure auto-reply
    if (selectedLocation === "all") {
      toast.error("Please select a specific location to configure auto-reply");
      return;
    }

    if (autoReplySettings.enabled) {
      // Turning off - save to database
      const result = await toggleAutoReplyAction(selectedLocation, false);
      if (result.success) {
        setAutoReplySettings((prev) => ({ ...prev, enabled: false }));
        toast.info("Auto-reply disabled");
      } else {
        toast.error(result.error || "Failed to disable auto-reply");
      }
    } else {
      // Turning on - open settings drawer
      setSettingsOpen(true);
    }
  };

  const handleSaveSettings = async (settings: AutoReplySettingsFormValues) => {
    if (selectedLocation === "all") {
      toast.error("Please select a specific location to save settings");
      return;
    }

    // Save to database
    const fullSettings: LocationSettings = {
      autoReply: settings,
    };

    const result = await saveLocationSettingsAction(selectedLocation, fullSettings);

    if (result.success) {
      setAutoReplySettings(settings);
      toast.success(
        settings.enabled
          ? "Auto-reply enabled successfully!"
          : "Settings saved successfully!"
      );
    } else {
      toast.error(result.error || "Failed to save settings");
    }
  };

  // Check if auto-reply can be configured (need specific location)
  const canConfigureAutoReply = selectedLocation !== "all";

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
        autoReplyDisabled={!canConfigureAutoReply}
        isLoadingSettings={isLoadingSettings}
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
        locationId={selectedLocation !== "all" ? selectedLocation : undefined}
      />

      {/* AI Reply Dialog */}
      {selectedReview && selectedReview.locationId && (
        <AIReplyDialog
          open={aiReplyDialogOpen}
          onOpenChange={setAiReplyDialogOpen}
          review={selectedReview}
          locationName={
            locations.find((loc) => loc.id === selectedReview.locationId)?.name ||
            initialReviews.find((r) => r.locationId === selectedReview.locationId)?.locationName ||
            "Your Business"
          }
          locationId={selectedReview.locationId}
          existingReply={existingReply}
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
                    locationId: review.locationId,
                    reviewerName: review.reviewerName,
                    reviewerPhotoUrl: review.reviewerPhotoUrl,
                    starRating: review.starRating,
                    comment: review.comment,
                    reply: review.reply,
                    isReplied: review.isReplied ?? false,
                    reviewDate: review.reviewDate,
                  }}
                  locationName={review.locationName}
                  onGenerateAIReply={() => handleGenerateAIReply({
                    id: review.id,
                    locationId: review.locationId,
                    reviewerName: review.reviewerName,
                    starRating: review.starRating,
                    comment: review.comment,
                  })}
                  onWriteReply={() => handleWriteReply({
                    id: review.id,
                    locationId: review.locationId,
                    reviewerName: review.reviewerName,
                    starRating: review.starRating,
                    comment: review.comment,
                  })}
                  onEditReply={() => handleEditReply({
                    id: review.id,
                    locationId: review.locationId,
                    reviewerName: review.reviewerName,
                    starRating: review.starRating,
                    comment: review.comment,
                    reply: review.reply,
                  })}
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
