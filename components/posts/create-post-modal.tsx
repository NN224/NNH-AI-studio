// components/posts/create-post-modal.tsx
"use client";

import { useState, useEffect } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { format } from "date-fns";
import { createPostAction } from "@/app/actions/posts";
import { createClient as createSupabaseClient } from "@/lib/supabase/client";
import { useLocale, useTranslations } from "next-intl";
import { logWarn } from "@/lib/logger";
import { STORAGE_CACHE_CONTROL_SECONDS } from "@/lib/constants";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  CustomSelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dropzone,
  DropzoneContent,
  DropzoneEmptyState,
} from "@/components/ui/dropzone";
import { useSupabaseUpload } from "@/hooks/use-supabase-upload";
import { useAIPostGenerator } from "@/hooks/use-ai-post-generator";
import {
  usePostTemplates,
  DEFAULT_TEMPLATES,
  type PostTemplate,
} from "@/hooks/use-post-templates";
import {
  createPostSchema,
  type CreatePostFormData,
  type PostTopicType,
  type CTAType,
  type AITone,
  defaultPostFormValues,
  ctaTypes,
  aiTones,
} from "@/lib/validations/post";
import {
  validateMediaFile,
  getAcceptedFileTypes,
  MEDIA_REQUIREMENTS,
} from "@/lib/validations/media";
import {
  extractVideoFrames,
  frameToFile,
  type VideoFrame,
} from "@/lib/utils/video-frames";
import { normalizeScheduledAtForTimezone } from "@/lib/posts/schedule-timezone";
import { cn } from "@/lib/utils";
import {
  Plus,
  Sparkles,
  Calendar,
  Tag,
  Newspaper,
  Clock,
  Loader2,
  ChevronDown,
  Globe,
  Eye,
  Edit3,
  FolderOpen,
  Wand2,
  RefreshCw,
  AlertTriangle,
  Lock,
  Film,
  Check,
} from "lucide-react";
import { logError } from "@/lib/logger";

const isDefined = <T,>(value: T | null | undefined): value is T =>
  value !== null && value !== undefined;

const hasValue = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== "";

function getPublicPostMediaUrls(
  locationId: string,
  fileNames: string[],
): string[] {
  const supabase = createSupabaseClient();

  return fileNames
    .map((name) => {
      const { data } = supabase.storage
        .from("post-media")
        .getPublicUrl(`locations/${locationId}/posts/${name}`);

      return data.publicUrl;
    })
    .filter(hasValue);
}

function buildEventDetailsForAi(input: {
  title?: string;
  startDate?: string;
  startTime?: string;
  endDate?: string;
  endTime?: string;
}): string | undefined {
  const details = [
    hasValue(input.title) ? `Event: ${input.title}` : null,
    hasValue(input.startDate)
      ? `Starts: ${input.startDate}${hasValue(input.startTime) ? ` ${input.startTime}` : ""}`
      : null,
    hasValue(input.endDate)
      ? `Ends: ${input.endDate}${hasValue(input.endTime) ? ` ${input.endTime}` : ""}`
      : null,
  ].filter((detail): detail is string => detail !== null);

  return details.length > 0 ? details.join(" | ") : undefined;
}

function buildOfferDetailsForAi(input: {
  couponCode?: string;
  redeemOnlineUrl?: string;
  termsConditions?: string;
}): string | undefined {
  const details = [
    hasValue(input.couponCode) ? `Coupon code: ${input.couponCode}` : null,
    hasValue(input.redeemOnlineUrl)
      ? `Redeem URL: ${input.redeemOnlineUrl}`
      : null,
    hasValue(input.termsConditions) ? `Terms: ${input.termsConditions}` : null,
  ].filter((detail): detail is string => detail !== null);

  return details.length > 0 ? details.join(" | ") : undefined;
}

interface CreatePostModalProps {
  locationId: string;
  locationName?: string;
  locationTimezone?: string;
  canUseAI?: boolean;
  onUpgradeClick?: () => void;
  onSuccess?: () => void;
  trigger?: React.ReactNode;
}

export function CreatePostModal({
  locationId,
  locationName = "Your Business",
  locationTimezone = "Asia/Dubai",
  canUseAI = true,
  onUpgradeClick,
  onSuccess,
  trigger,
}: CreatePostModalProps): React.JSX.Element {
  const t = useTranslations("create_post");
  const locale = useLocale();
  const aiLocale: "en" | "ar" = locale === "ar" ? "ar" : "en";
  const getTopicTypeLabel = (type: PostTopicType): string =>
    t(
      {
        STANDARD: "topic_type_standard",
        EVENT: "topic_type_event",
        OFFER: "topic_type_offer",
      }[type],
    );
  const getCTALabel = (type: CTAType): string =>
    t(
      {
        NONE: "cta_none",
        BOOK: "cta_book",
        ORDER: "cta_order",
        BUY: "cta_buy",
        LEARN_MORE: "cta_learn_more",
        SIGN_UP: "cta_sign_up",
        CALL: "cta_call",
        GET_OFFER: "cta_get_offer",
      }[type],
    );
  const getAIToneLabel = (tone: AITone): string =>
    t(
      {
        professional: "tone_professional",
        friendly: "tone_friendly",
        urgent: "tone_urgent",
        promotional: "tone_promotional",
        casual: "tone_casual",
      }[tone],
    );
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");
  const [aiTone, setAiTone] = useState<AITone>("professional");
  const [isPreviewExpanded, setIsPreviewExpanded] = useState(false);
  const [mediaValidationErrors, setMediaValidationErrors] = useState<string[]>(
    [],
  );
  const [isValidatingMedia, setIsValidatingMedia] = useState(false);

  // Video frame extraction state
  const [videoFrames, setVideoFrames] = useState<VideoFrame[]>([]);
  const [selectedFrame, setSelectedFrame] = useState<VideoFrame | null>(null);
  const [isExtractingFrames, setIsExtractingFrames] = useState(false);

  // AI Generator
  const { generate, improve, isGenerating } = useAIPostGenerator();

  // Templates
  const { templates, createTemplate, incrementUsage } =
    usePostTemplates(locationId);

  // Form setup with react-hook-form + zod
  const form = useForm<CreatePostFormData>({
    resolver: zodResolver(createPostSchema) as Resolver<CreatePostFormData>,
    defaultValues: defaultPostFormValues,
  });

  const {
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
    reset,
  } = form;

  // Watch form values for live preview
  const watchedValues = watch();
  const topicType = watch("topicType");
  const summary = watch("summary") ?? "";
  const ctaType = watch("ctaType");
  const scheduleMode = watch("scheduleMode");
  const hasSummary = hasValue(summary);
  const scheduledAtValue = watchedValues.scheduledAt;
  const hasScheduledAt = hasValue(scheduledAtValue);
  const shouldTruncateSummary = hasSummary && summary.length > 60;
  const eventTitleValue = watchedValues.eventTitle;
  const hasEventTitle = hasValue(eventTitleValue);
  const eventStartDate = watchedValues.eventSchedule?.startDate;
  const eventStartTime = watchedValues.eventSchedule?.startTime;
  const hasEventStartDate = hasValue(eventStartDate);
  const hasEventStartTime = hasValue(eventStartTime);
  const offerCouponCode = watchedValues.offer?.couponCode;
  const hasOfferCouponCode = hasValue(offerCouponCode);

  // Media upload with Google Business Profile requirements
  const uploadProps = useSupabaseUpload({
    bucketName: "post-media",
    path: `locations/${locationId}/posts`,
    allowedMimeTypes: [
      "image/jpeg",
      "image/png",
      "video/mp4",
      "video/quicktime",
    ],
    maxFiles: 10,
    maxFileSize: MEDIA_REQUIREMENTS.video.maxSizeBytes, // 50MB (Supabase limit)
    upsert: true, // Allow overwriting existing files with same name
  });

  const primaryFile =
    uploadProps.files.length > 0 ? uploadProps.files[0] : undefined;
  const primaryPreview = primaryFile?.preview;
  const hasPrimaryPreview = hasValue(primaryPreview);
  const isPrimaryVideo = primaryFile?.type.startsWith("video/") ?? false;
  const setUploadFiles = uploadProps.setFiles;

  // Validate media files when they are added
  useEffect(() => {
    const validateFiles = async (): Promise<void> => {
      if (uploadProps.files.length === 0) {
        setMediaValidationErrors([]);
        return;
      }

      setIsValidatingMedia(true);
      const errors: string[] = [];

      for (const file of uploadProps.files) {
        const result = await validateMediaFile(file);
        if (!result.valid) {
          errors.push(
            ...result.errors.map((e) => `${file.name}: ${e.message}`),
          );
        }
      }

      setMediaValidationErrors(errors);
      setIsValidatingMedia(false);

      // Show toast for critical errors
      if (errors.length > 0) {
        toast.error(t("files_dont_meet_requirements"), {
          description: errors[0],
        });
      }
    };

    void validateFiles().catch((error) => {
      logError("Failed to validate media files:", error);
      setMediaValidationErrors([]);
      setIsValidatingMedia(false);
    });
  }, [uploadProps.files, t]);

  // Extract frames from video when uploaded
  useEffect(() => {
    const extractFrames = async (): Promise<void> => {
      // Find video files
      const videoFile = uploadProps.files.find((f: File) =>
        f.type.startsWith("video/"),
      );

      if (videoFile === undefined) {
        setVideoFrames([]);
        setSelectedFrame(null);
        return;
      }

      setIsExtractingFrames(true);
      try {
        const frames = await extractVideoFrames(videoFile, 6);
        setVideoFrames(frames);
        // Auto-select first frame
        if (frames.length > 0) {
          setSelectedFrame(frames[0]);
        }
      } catch (error) {
        logError("Failed to extract video frames:", error);
        toast.error(t("failed_extract_video_frames"));
      } finally {
        setIsExtractingFrames(false);
      }
    };

    void extractFrames();
  }, [t, uploadProps.files]);

  // Reset form when modal closes
  useEffect(() => {
    if (!open) {
      reset(defaultPostFormValues);
      setUploadFiles([]);
      setMobileTab("edit");
      setIsPreviewExpanded(false);
      setMediaValidationErrors([]);
      setVideoFrames([]);
      setSelectedFrame(null);
    }
  }, [open, reset, setUploadFiles]);

  // Handle AI content generation
  const handleAIGenerate = async (): Promise<void> => {
    try {
      const eventDetails = buildEventDetailsForAi({
        title: watchedValues.eventTitle,
        startDate: watchedValues.eventSchedule?.startDate,
        startTime: watchedValues.eventSchedule?.startTime,
        endDate: watchedValues.eventSchedule?.endDate,
        endTime: watchedValues.eventSchedule?.endTime,
      });
      const offerDetails = buildOfferDetailsForAi({
        couponCode: watchedValues.offer?.couponCode,
        redeemOnlineUrl: watchedValues.offer?.redeemOnlineUrl,
        termsConditions: watchedValues.offer?.termsConditions,
      });

      const content = await generate({
        locationId,
        topicType,
        tone: aiTone,
        locale: aiLocale,
        eventTitle: eventDetails,
        offerDetails,
      });
      setValue("summary", content);
      toast.success(t("content_generated"));
    } catch {
      toast.error(t("failed_generate_content"));
    }
  };

  // Handle AI improve
  const handleAIImprove = async (): Promise<void> => {
    if (!hasSummary) {
      toast.error(t("write_content_first"));
      return;
    }
    try {
      const improved = await improve({
        locationId,
        content: summary,
        tone: aiTone,
        topicType,
        locale: aiLocale,
      });
      setValue("summary", improved);
      toast.success(t("content_improved"));
    } catch {
      toast.error(t("failed_improve_content"));
    }
  };

  const handlePreviewToggle = (): void => {
    if (shouldTruncateSummary) {
      setIsPreviewExpanded((prev) => !prev);
    }
  };

  // Handle template load
  const handleLoadTemplate = (template: PostTemplate): void => {
    setValue("topicType", template.topicType);
    if (hasValue(template.summary)) setValue("summary", template.summary);
    if (isDefined(template.ctaType)) setValue("ctaType", template.ctaType);
    if (hasValue(template.ctaUrl)) setValue("ctaUrl", template.ctaUrl);
    if (hasValue(template.eventTitle))
      setValue("eventTitle", template.eventTitle);
    if (hasValue(template.offerCouponCode))
      setValue("offer.couponCode", template.offerCouponCode);
    if (hasValue(template.offerTerms))
      setValue("offer.termsConditions", template.offerTerms);
    if (hasValue(template.offerRedeemUrl))
      setValue("offer.redeemOnlineUrl", template.offerRedeemUrl);
    if (isDefined(template.aiTone)) setAiTone(template.aiTone);

    // Increment usage for non-default templates
    if (!template.id.startsWith("default-")) {
      void incrementUsage(template.id);
    }

    toast.success(t("template_loaded", { name: template.name }));
  };

  // Handle save as template
  const handleSaveAsTemplate = async (): Promise<void> => {
    const templateName = watchedValues.templateName ?? "";
    if (!hasValue(templateName)) {
      toast.error(t("enter_template_name"));
      return;
    }

    const ctaUrl = watchedValues.ctaUrl;
    const eventTitle = watchedValues.eventTitle;
    const offerCouponCode = watchedValues.offer?.couponCode;
    const offerTerms = watchedValues.offer?.termsConditions;
    const offerRedeemUrl = watchedValues.offer?.redeemOnlineUrl;

    try {
      await createTemplate({
        name: templateName,
        topicType,
        summary: hasSummary ? summary : undefined,
        ctaType: ctaType !== "NONE" ? ctaType : undefined,
        ctaUrl: hasValue(ctaUrl) ? ctaUrl : undefined,
        eventTitle: hasValue(eventTitle) ? eventTitle : undefined,
        offerCouponCode: hasValue(offerCouponCode)
          ? offerCouponCode
          : undefined,
        offerTerms: hasValue(offerTerms) ? offerTerms : undefined,
        offerRedeemUrl: hasValue(offerRedeemUrl) ? offerRedeemUrl : undefined,
        aiTone,
      });
      setValue("saveAsTemplate", false);
      setValue("templateName", "");
    } catch {
      toast.error(t("failed_save_template"));
    }
  };

  // Handle form submission
  const onSubmit = async (data: CreatePostFormData): Promise<void> => {
    setIsSubmitting(true);

    try {
      // Upload media if any
      let mediaUrls: string[] = [];

      // Check if we have a video with selected frame - use frame instead
      const hasVideo = uploadProps.files.some((f: File) =>
        f.type.startsWith("video/"),
      );

      if (hasVideo && isDefined(selectedFrame)) {
        // Upload the selected frame as an image instead of video
        logWarn("[Post] Video detected, uploading selected frame instead");

        // Find the video file to get its name
        const videoFile = uploadProps.files.find((f: File) =>
          f.type.startsWith("video/"),
        );
        const videoFileName = videoFile?.name ?? "video.mp4";
        const frameFile = frameToFile(selectedFrame, videoFileName);

        // Get other non-video files (photos)
        const photoFiles = uploadProps.files.filter(
          (f: File) => !f.type.startsWith("video/"),
        );

        // Create a temporary files array with frame + photos
        const filesToUpload = [frameFile, ...photoFiles];

        // Upload using the same bucket path
        const uploadPromises = filesToUpload.map(async (file: File) => {
          const ext = file.name.split(".").pop() ?? "jpg";
          const baseName = file.name
            .replace(/\.[^/.]+$/, "")
            .replace(/[^a-zA-Z0-9-_]/g, "_")
            .substring(0, 50);
          const timestamp = Date.now();
          const sanitizedName = `${baseName}_${timestamp}.${ext}`;
          const uploadPath = `locations/${locationId}/posts/${sanitizedName}`;

          const supabase = createSupabaseClient();

          const { error } = await supabase.storage
            .from("post-media")
            .upload(uploadPath, file, {
              cacheControl: STORAGE_CACHE_CONTROL_SECONDS,
              upsert: true,
            });

          if (error) {
            logError("[Post] Frame upload failed:", error);
            throw error;
          }

          return sanitizedName;
        });

        const uploadedFiles = await Promise.all(uploadPromises);
        logWarn("[Post] Frame upload returned", { uploadedFiles });

        mediaUrls = getPublicPostMediaUrls(locationId, uploadedFiles);
        logWarn("[Post] Media URLs (from frame)", { mediaUrls });
      } else if (uploadProps.files.length > 0) {
        // No video or no selected frame - use regular upload
        logWarn("[Post] Starting upload for files", {
          fileCount: uploadProps.files.length,
        });
        const uploadedFiles = await uploadProps.onUpload();
        logWarn("[Post] Upload returned", { uploadedFiles });

        mediaUrls = getPublicPostMediaUrls(locationId, uploadedFiles);
        logWarn("[Post] Media URLs", { mediaUrls });
      }

      // Build scheduled datetime with location timezone
      let scheduledAt: string | undefined;
      if (data.scheduleMode === "scheduled") {
        const normalizedScheduledAt = normalizeScheduledAtForTimezone(
          data.scheduledAt,
          locationTimezone,
        );

        if (normalizedScheduledAt === null) {
          throw new Error(t("schedule_date_and_time"));
        }

        scheduledAt = normalizedScheduledAt;
      }

      // Build the post data
      const postData = {
        locationId,
        topicType: data.topicType,
        summary: data.summary,
        callToAction:
          data.ctaType !== "NONE"
            ? {
                actionType: data.ctaType,
                url: hasValue(data.ctaUrl) ? data.ctaUrl : undefined,
              }
            : undefined,
        event:
          data.topicType === "EVENT" &&
          hasValue(data.eventTitle) &&
          isDefined(data.eventSchedule)
            ? {
                title: data.eventTitle,
                schedule: data.eventSchedule,
              }
            : undefined,
        offer:
          data.topicType === "OFFER"
            ? {
                couponCode: hasValue(data.offer?.couponCode)
                  ? data.offer?.couponCode
                  : undefined,
                redeemOnlineUrl: hasValue(data.offer?.redeemOnlineUrl)
                  ? data.offer?.redeemOnlineUrl
                  : undefined,
                termsConditions: hasValue(data.offer?.termsConditions)
                  ? data.offer?.termsConditions
                  : undefined,
              }
            : undefined,
        scheduledAt,
        mediaUrls: mediaUrls.length > 0 ? mediaUrls : undefined,
      };

      logWarn("[Post] Sending to createPostAction", {
        postData: JSON.stringify(postData, null, 2),
      });

      // Use server action to create post
      const result = await createPostAction(postData);

      logWarn("[Post] Create action result", { result });

      if (!result.success) {
        logError("[Post] Create failed", new Error(result.error), {
          fieldErrors: result.fieldErrors,
        });
        throw new Error(result.error ?? "Failed to create post");
      }

      // Save as template if requested
      if (data.saveAsTemplate && hasValue(data.templateName)) {
        await handleSaveAsTemplate();
      }

      toast.success(
        hasValue(scheduledAt) ? t("post_scheduled") : t("post_published"),
      );
      setOpen(false);
      onSuccess?.();
    } catch (error) {
      logError("[Post] Error during submission:", error);
      toast.error(
        error instanceof Error ? error.message : t("failed_create_post"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            {t("create_post")}
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="sm:max-w-5xl w-[95vw] h-[85vh] p-0 overflow-hidden flex flex-col bg-zinc-900 border-orange-500">
        {/* Header */}
        <DialogHeader className="px-6 py-4 border-b border-zinc-800 shrink-0">
          <DialogTitle>{t("create_new_post")}</DialogTitle>
          <DialogDescription>{t("share_update_desc")}</DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(event) => {
            void handleSubmit(onSubmit)(event);
          }}
          className="flex-1 flex flex-col overflow-hidden"
        >
          {/* Mobile Tabs */}
          <div className="md:hidden border-b border-zinc-800 shrink-0">
            <Tabs
              value={mobileTab}
              onValueChange={(v) => setMobileTab(v as "edit" | "preview")}
            >
              <TabsList className="w-full rounded-none bg-transparent">
                <TabsTrigger value="edit" className="flex-1 gap-2">
                  <Edit3 className="w-4 h-4" />
                  {t("edit")}
                </TabsTrigger>
                <TabsTrigger value="preview" className="flex-1 gap-2">
                  <Eye className="w-4 h-4" />
                  {t("preview")}
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Body: Split Screen with Grid */}
          <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
            {/* Left Side: Editor (7 Columns ~ 58%) */}
            <div
              className={cn(
                "md:col-span-7 p-5 pr-4 overflow-y-auto border-r border-zinc-800 space-y-4 scrollbar-thin",
                mobileTab === "preview" && "hidden md:block",
              )}
            >
              {/* Post Type Selection - Compact Horizontal */}
              <div>
                <Label className="mb-2 block text-xs text-zinc-400">
                  {t("post_type")}
                </Label>
                <div className="flex gap-2">
                  {(["STANDARD", "EVENT", "OFFER"] as PostTopicType[]).map(
                    (type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setValue("topicType", type)}
                        className={cn(
                          "flex items-center gap-2 px-4 py-2 rounded-lg border transition-all text-sm",
                          topicType === type
                            ? "border-primary bg-primary/10 text-white"
                            : "border-zinc-700 bg-zinc-800/50 text-zinc-400 hover:border-zinc-600 hover:text-zinc-300",
                        )}
                      >
                        {type === "STANDARD" && (
                          <Newspaper className="w-4 h-4" />
                        )}
                        {type === "EVENT" && <Calendar className="w-4 h-4" />}
                        {type === "OFFER" && <Tag className="w-4 h-4" />}
                        <span className="font-medium">
                          {getTopicTypeLabel(type)}
                        </span>
                      </button>
                    ),
                  )}
                </div>
              </div>

              {/* Media Upload - Compact */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs text-zinc-400">
                    {t("photos_videos")}
                  </Label>
                  {isValidatingMedia && (
                    <span className="flex items-center gap-1 text-xs text-zinc-500">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      {t("validating")}
                    </span>
                  )}
                </div>
                <Dropzone
                  {...uploadProps}
                  accept={getAcceptedFileTypes()}
                  className={cn(
                    "border-dashed transition-colors",
                    mediaValidationErrors.length > 0
                      ? "border-red-500/50 bg-red-500/5"
                      : "border-zinc-700/50 bg-zinc-800/20 hover:border-zinc-600 hover:bg-zinc-800/40",
                  )}
                >
                  <DropzoneEmptyState />
                  <DropzoneContent />
                </Dropzone>

                {/* Media Requirements Info */}
                <div className="mt-2 text-[10px] text-zinc-500 space-y-0.5">
                  <p>{t("media_photos_requirement")}</p>
                  <p>{t("media_videos_requirement")}</p>
                </div>

                {/* Validation Errors */}
                {mediaValidationErrors.length > 0 && (
                  <div className="mt-2 p-2 bg-red-500/10 border border-red-500/20 rounded-lg">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        {mediaValidationErrors.map((error, i) => (
                          <p key={i} className="text-xs text-red-400">
                            {error}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Video Frame Selection */}
                {(isExtractingFrames || videoFrames.length > 0) && (
                  <div className="mt-3 p-3 bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/20 rounded-xl">
                    <div className="flex items-center gap-2 mb-2">
                      <Film className="w-4 h-4 text-purple-400" />
                      <span className="text-xs font-medium text-purple-300">
                        {t("select_video_thumbnail")}
                      </span>
                      {isExtractingFrames && (
                        <Loader2 className="w-3 h-3 animate-spin text-purple-400 ml-auto" />
                      )}
                    </div>
                    {isExtractingFrames ? (
                      <div className="flex items-center justify-center py-4">
                        <span className="text-xs text-zinc-500">
                          {t("extracting_frames")}
                        </span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2">
                        {videoFrames.map((frame, index) => (
                          <button
                            key={index}
                            type="button"
                            onClick={() => setSelectedFrame(frame)}
                            className={cn(
                              "relative aspect-video rounded-lg overflow-hidden border-2 transition-all hover:scale-105",
                              selectedFrame?.timestamp === frame.timestamp
                                ? "border-purple-500 ring-2 ring-purple-500/30"
                                : "border-transparent hover:border-zinc-600",
                            )}
                          >
                            <img
                              src={frame.dataUrl}
                              alt={`Frame at ${frame.timestamp.toFixed(1)}s`}
                              className="w-full h-full object-cover"
                            />
                            {selectedFrame?.timestamp === frame.timestamp && (
                              <div className="absolute inset-0 bg-purple-500/20 flex items-center justify-center">
                                <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center">
                                  <Check className="w-4 h-4 text-white" />
                                </div>
                              </div>
                            )}
                            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-1">
                              <span className="text-[10px] text-white">
                                {frame.timestamp.toFixed(1)}s
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                    <p className="text-[10px] text-zinc-500 mt-2">
                      {t("video_thumbnail_note")}
                    </p>
                  </div>
                )}
              </div>

              {/* Post Content with AI */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs text-zinc-400">
                    {t("post_content")}
                  </Label>
                  <div className="flex items-center gap-2">
                    {/* AI Tone Selector */}
                    <Select
                      value={aiTone}
                      onValueChange={(v) => setAiTone(v as AITone)}
                    >
                      <SelectTrigger className="w-[130px] h-8 text-xs bg-zinc-800/50">
                        <SelectValue />
                      </SelectTrigger>
                      <CustomSelectContent>
                        {aiTones.map((tone) => (
                          <SelectItem key={tone} value={tone}>
                            {getAIToneLabel(tone)}
                          </SelectItem>
                        ))}
                      </CustomSelectContent>
                    </Select>

                    {/* AI Actions Dropdown or Upgrade Button */}
                    {canUseAI ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="gap-1.5 text-primary"
                            isLoading={isGenerating}
                            loadingText={t("ai")}
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            {t("ai")}
                            <ChevronDown className="w-3 h-3" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => {
                              void handleAIGenerate();
                            }}
                          >
                            <Wand2 className="w-4 h-4 mr-2" />
                            {t("generate_from_dna")}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              void handleAIImprove();
                            }}
                            disabled={!hasSummary}
                          >
                            <RefreshCw className="w-4 h-4 mr-2" />
                            {t("improve_my_text")}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-1.5 border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 hover:text-amber-300"
                        onClick={onUpgradeClick}
                      >
                        <Lock className="w-3.5 h-3.5" />
                        {t("upgrade_for_ai")}
                      </Button>
                    )}
                  </div>
                </div>
                <Textarea
                  {...form.register("summary")}
                  rows={4}
                  placeholder={t("placeholder_content")}
                  className="bg-zinc-800/50 border-white/10 resize-none"
                />
                <div className="flex justify-between mt-2">
                  <p className="text-xs text-zinc-500">
                    {summary.length} / 1,500 {t("characters")}
                  </p>
                  {errors.summary && (
                    <p className="text-xs text-red-400">
                      {errors.summary.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Event Fields */}
              {topicType === "EVENT" && (
                <div className="space-y-4 p-4 bg-purple-500/5 border border-purple-500/20 rounded-xl">
                  <h4 className="font-medium text-purple-400 flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    {t("event_details")}
                  </h4>
                  <div>
                    <Label className="mb-2 block">{t("event_title")}</Label>
                    <Input
                      {...form.register("eventTitle")}
                      placeholder={t("placeholder_event_title")}
                      className="bg-zinc-800/50 border-white/10"
                    />
                    {errors.eventTitle && (
                      <p className="text-xs text-red-400 mt-1">
                        {errors.eventTitle.message}
                      </p>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="mb-2 block">{t("start_date")}</Label>
                      <Input
                        type="date"
                        {...form.register("eventSchedule.startDate")}
                        className="bg-zinc-800/50 border-white/10"
                      />
                    </div>
                    <div>
                      <Label className="mb-2 block">
                        {t("start_time_optional")}
                      </Label>
                      <Input
                        type="time"
                        {...form.register("eventSchedule.startTime")}
                        className="bg-zinc-800/50 border-white/10"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="mb-2 block">
                        {t("end_date_optional")}
                      </Label>
                      <Input
                        type="date"
                        {...form.register("eventSchedule.endDate")}
                        className="bg-zinc-800/50 border-white/10"
                      />
                    </div>
                    <div>
                      <Label className="mb-2 block">
                        {t("end_time_optional")}
                      </Label>
                      <Input
                        type="time"
                        {...form.register("eventSchedule.endTime")}
                        className="bg-zinc-800/50 border-white/10"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Offer Fields */}
              {topicType === "OFFER" && (
                <div className="space-y-4 p-4 bg-green-500/5 border border-green-500/20 rounded-xl">
                  <h4 className="font-medium text-green-400 flex items-center gap-2">
                    <Tag className="w-4 h-4" />
                    {t("offer_details")}
                  </h4>
                  <div>
                    <Label className="mb-2 block">
                      {t("coupon_code_optional")}
                    </Label>
                    <Input
                      {...form.register("offer.couponCode")}
                      placeholder={t("placeholder_coupon")}
                      className="bg-zinc-800/50 border-white/10"
                    />
                  </div>
                  <div>
                    <Label className="mb-2 block">
                      {t("redemption_url_optional")}
                    </Label>
                    <Input
                      {...form.register("offer.redeemOnlineUrl")}
                      placeholder="https://..."
                      className="bg-zinc-800/50 border-white/10"
                    />
                  </div>
                  <div>
                    <Label className="mb-2 block">
                      {t("terms_conditions_optional")}
                    </Label>
                    <Textarea
                      {...form.register("offer.termsConditions")}
                      rows={2}
                      placeholder={t("any_restrictions")}
                      className="bg-zinc-800/50 border-white/10 resize-none"
                    />
                  </div>
                </div>
              )}

              {/* Call to Action */}
              <div>
                <Label className="mb-3 block">
                  {t("call_to_action_optional")}
                </Label>
                <div className="flex gap-3">
                  <Select
                    value={ctaType}
                    onValueChange={(v) => setValue("ctaType", v as CTAType)}
                  >
                    <SelectTrigger className="flex-1 bg-zinc-800/50 border-white/10">
                      <SelectValue placeholder={t("cta_none")} />
                    </SelectTrigger>
                    <CustomSelectContent>
                      {ctaTypes.map((type) => (
                        <SelectItem key={type} value={type}>
                          {getCTALabel(type)}
                        </SelectItem>
                      ))}
                    </CustomSelectContent>
                  </Select>
                  {isDefined(ctaType) &&
                    ctaType !== "NONE" &&
                    ctaType !== "CALL" && (
                      <Input
                        {...form.register("ctaUrl")}
                        placeholder="https://..."
                        className="flex-1 bg-zinc-800/50 border-white/10"
                      />
                    )}
                </div>
                {errors.ctaUrl && (
                  <p className="text-xs text-red-400 mt-1">
                    {errors.ctaUrl.message}
                  </p>
                )}
              </div>

              {/* Templates */}
              <div>
                <Label className="mb-3 block">{t("templates")}</Label>
                <div className="flex gap-2">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button type="button" variant="outline" className="gap-2">
                        <FolderOpen className="w-4 h-4" />
                        {t("load_template")}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-56">
                      <DropdownMenuLabel>
                        {t("default_templates")}
                      </DropdownMenuLabel>
                      {DEFAULT_TEMPLATES.map((tmpl) => (
                        <DropdownMenuItem
                          key={tmpl.id}
                          onClick={() => handleLoadTemplate(tmpl)}
                        >
                          <span className="mr-2">{tmpl.icon}</span>
                          {tmpl.name}
                        </DropdownMenuItem>
                      ))}
                      {templates.length > 0 && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuLabel>
                            {t("your_templates")}
                          </DropdownMenuLabel>
                          {templates.map((tmpl) => (
                            <DropdownMenuItem
                              key={tmpl.id}
                              onClick={() => handleLoadTemplate(tmpl)}
                            >
                              <span className="mr-2">{tmpl.icon}</span>
                              {tmpl.name}
                            </DropdownMenuItem>
                          ))}
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="saveAsTemplate"
                      checked={watch("saveAsTemplate")}
                      onCheckedChange={(checked) =>
                        setValue("saveAsTemplate", checked === true)
                      }
                    />
                    <label
                      htmlFor="saveAsTemplate"
                      className="text-sm text-zinc-400 cursor-pointer"
                    >
                      {t("save_as_template")}
                    </label>
                  </div>
                </div>
                {watch("saveAsTemplate") && (
                  <Input
                    {...form.register("templateName")}
                    placeholder={t("placeholder_template_name")}
                    className="mt-3 bg-zinc-800/50 border-white/10"
                  />
                )}
              </div>

              {/* Schedule */}
              <div className="p-4 bg-zinc-800/30 rounded-xl border border-white/5">
                <div className="flex items-center gap-4 mb-3">
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      id="publishNow"
                      checked={scheduleMode === "now"}
                      onChange={() => setValue("scheduleMode", "now")}
                      className="w-4 h-4"
                    />
                    <label
                      htmlFor="publishNow"
                      className="text-sm cursor-pointer"
                    >
                      {t("publish_now")}
                    </label>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      id="scheduleFor"
                      checked={scheduleMode === "scheduled"}
                      onChange={() => setValue("scheduleMode", "scheduled")}
                      className="w-4 h-4"
                    />
                    <label
                      htmlFor="scheduleFor"
                      className="text-sm cursor-pointer"
                    >
                      {t("schedule_for_later")}
                    </label>
                  </div>
                </div>

                {scheduleMode === "scheduled" && (
                  <div className="space-y-3">
                    <Input
                      type="datetime-local"
                      {...form.register("scheduledAt")}
                      className="bg-zinc-800/50 border-white/10"
                    />
                    <div className="flex items-center gap-2 text-xs text-zinc-500">
                      <Globe className="w-3.5 h-3.5" />
                      <span>
                        {t("timezone_note", { timezone: locationTimezone })}
                      </span>
                    </div>
                    {errors.scheduledAt && (
                      <p className="text-xs text-red-400">
                        {errors.scheduledAt.message}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right Side: Preview (5 Columns ~ 42%) */}
            <div
              className={cn(
                "md:col-span-5 bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 p-4 overflow-y-auto flex flex-col items-center justify-center scrollbar-thin",
                mobileTab === "edit" && "hidden md:flex",
              )}
            >
              {/* Preview Header */}
              <div className="flex items-center gap-2 mb-3 self-start">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-xs font-medium text-zinc-400">
                  {t("live_preview")}
                </span>
              </div>

              {/* Phone Mockup */}
              <div className="relative mx-auto w-full max-w-[280px]">
                {/* Phone Frame */}
                <div className="relative bg-zinc-800 rounded-[2.5rem] p-2 shadow-2xl ring-1 ring-zinc-700">
                  {/* Phone Inner Bezel */}
                  <div className="bg-black rounded-[2rem] overflow-hidden">
                    {/* Status Bar */}
                    <div className="bg-white px-6 py-2 flex items-center justify-between">
                      <span className="text-[10px] font-medium text-gray-900">
                        9:41
                      </span>
                      <div className="absolute left-1/2 -translate-x-1/2 w-20 h-5 bg-black rounded-full" />
                      <div className="flex items-center gap-1">
                        <svg
                          className="w-3 h-3 text-gray-900"
                          fill="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path d="M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9-4.03-9-9-9zm0 16c-3.86 0-7-3.14-7-7s3.14-7 7-7 7 3.14 7 7-3.14 7-7 7z" />
                        </svg>
                        <svg
                          className="w-3 h-3 text-gray-900"
                          fill="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path d="M2 17h20v2H2v-2zm1.15-4.05L4 11.47l.85 1.48 1.3-.75-.85-1.48H7v-1.5H5.3l.85-1.47L4.85 7 4 8.47 3.15 7l-1.3.75.85 1.47H1v1.5h1.7l-.85 1.48 1.3.75zm6.7-.75l1.3.75.85-1.48.85 1.48 1.3-.75-.85-1.47H15v-1.5h-1.7l.85-1.47-1.3-.75-.85 1.47-.85-1.47-1.3.75.85 1.47H9v1.5h1.7l-.85 1.47zm7 0l1.3.75.85-1.48.85 1.48 1.3-.75-.85-1.47H22v-1.5h-1.7l.85-1.47-1.3-.75-.85 1.47-.85-1.47-1.3.75.85 1.47H16v1.5h1.7l-.85 1.47z" />
                        </svg>
                        <div className="w-5 h-2.5 bg-gray-900 rounded-sm" />
                      </div>
                    </div>

                    {/* Google Business App Header */}
                    <div className="bg-white px-3 py-2 border-b border-gray-100 flex items-center gap-2">
                      <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        />
                      </svg>
                      <span className="text-sm font-medium text-gray-900">
                        Google Business
                      </span>
                    </div>

                    {/* Post Content - Scrollable */}
                    <div className="bg-white h-[380px] overflow-y-auto scrollbar-thin">
                      {/* Business Header - At Top */}
                      <div className="p-3 pb-2">
                        <div className="flex items-start gap-2">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                            {locationName.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-900 truncate">
                              {locationName}
                            </p>
                            <p className="text-[10px] text-gray-500">
                              {scheduleMode === "scheduled" && hasScheduledAt
                                ? format(
                                    new Date(scheduledAtValue),
                                    "MMM d 'at' h:mm a",
                                  )
                                : "Just now"}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Media Preview */}
                      {uploadProps.files.length > 0 ? (
                        <div className="aspect-[4/3] bg-zinc-100 relative">
                          {/* Show selected frame if available, otherwise show video/image */}
                          {isDefined(selectedFrame) ? (
                            <>
                              <img
                                src={selectedFrame.dataUrl}
                                alt="Selected frame"
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute top-2 left-2 bg-purple-500/90 text-white text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1">
                                <Film className="w-3 h-3" />
                                Frame {selectedFrame.timestamp.toFixed(1)}s
                              </div>
                            </>
                          ) : hasPrimaryPreview ? (
                            isPrimaryVideo ? (
                              <video
                                src={primaryPreview}
                                className="w-full h-full object-cover"
                                muted
                                playsInline
                                autoPlay
                                loop
                              />
                            ) : (
                              <img
                                src={primaryPreview}
                                alt="Preview"
                                className="w-full h-full object-cover"
                              />
                            )
                          ) : null}
                          {uploadProps.files.length > 1 && (
                            <div className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                              +{uploadProps.files.length - 1}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="aspect-[4/3] bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center border-y border-gray-100">
                          <div className="text-center">
                            <div className="w-10 h-10 mx-auto mb-1.5 rounded-full bg-gray-200/80 flex items-center justify-center">
                              <svg
                                className="w-5 h-5 text-gray-400"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={1.5}
                                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                />
                              </svg>
                            </div>
                            <p className="text-[10px] text-gray-400">
                              {t("add_media")}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Post Body */}
                      <div className="p-3">
                        {/* Post Type Badge */}
                        {topicType !== "STANDARD" && (
                          <div
                            className={cn(
                              "inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium mb-2",
                              topicType === "EVENT" &&
                                "bg-purple-100 text-purple-700",
                              topicType === "OFFER" &&
                                "bg-green-100 text-green-700",
                            )}
                          >
                            {topicType === "EVENT" && (
                              <Calendar className="w-2.5 h-2.5" />
                            )}
                            {topicType === "OFFER" && (
                              <Tag className="w-2.5 h-2.5" />
                            )}
                            {topicType === "EVENT" ? t("event") : t("offer")}
                          </div>
                        )}

                        {/* Event Title */}
                        {topicType === "EVENT" && hasEventTitle && (
                          <h4 className="font-semibold text-gray-900 mb-1 text-sm">
                            {eventTitleValue}
                          </h4>
                        )}

                        {/* Post Content */}
                        <div
                          className="text-xs text-gray-700 leading-relaxed cursor-pointer group"
                          onClick={() => void handlePreviewToggle()}
                        >
                          {hasSummary ? (
                            <>
                              <p
                                className={cn(
                                  "whitespace-pre-wrap transition-all",
                                  !isPreviewExpanded && "line-clamp-2",
                                )}
                              >
                                {summary}
                              </p>
                              {!isPreviewExpanded && shouldTruncateSummary && (
                                <span className="text-blue-600 text-[10px] font-medium mt-0.5 inline-block group-hover:underline">
                                  ... {t("more")}
                                </span>
                              )}
                              {isPreviewExpanded && shouldTruncateSummary && (
                                <span className="text-blue-600 text-[10px] font-medium mt-0.5 inline-block group-hover:underline">
                                  {t("show_less")}
                                </span>
                              )}
                            </>
                          ) : (
                            <p className="text-gray-400 italic">
                              {t("start_typing_preview")}
                            </p>
                          )}
                        </div>

                        {/* Event Date */}
                        {topicType === "EVENT" && hasEventStartDate && (
                          <div className="mt-2 p-1.5 bg-purple-50 rounded flex items-center gap-1.5 text-[10px] text-purple-700">
                            <Calendar className="w-3 h-3" />
                            <span>
                              {format(new Date(eventStartDate), "EEE, MMM d")}
                              {hasEventStartTime
                                ? ` at ${eventStartTime ?? ""}`
                                : ""}
                            </span>
                          </div>
                        )}

                        {/* Offer Badge */}
                        {topicType === "OFFER" && hasOfferCouponCode && (
                          <div className="mt-2 p-1.5 bg-green-50 rounded flex items-center justify-between">
                            <span className="text-[10px] text-green-700 font-medium">
                              {t("code_label")}
                            </span>
                            <code className="bg-green-100 px-1.5 py-0.5 rounded text-green-800 font-mono text-[10px]">
                              {offerCouponCode}
                            </code>
                          </div>
                        )}

                        {/* CTA Button */}
                        {isDefined(ctaType) && ctaType !== "NONE" && (
                          <button className="mt-3 w-full py-2 bg-blue-600 text-white text-xs font-medium rounded-lg flex items-center justify-center gap-1">
                            {getCTALabel(ctaType)}
                            <svg
                              className="w-3 h-3"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 5l7 7-7 7"
                              />
                            </svg>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Phone Home Indicator */}
                    <div className="bg-white py-2 flex justify-center">
                      <div className="w-24 h-1 bg-gray-300 rounded-full" />
                    </div>
                  </div>
                </div>

                {/* Phone Side Buttons */}
                <div className="absolute -left-0.5 top-24 w-0.5 h-6 bg-zinc-700 rounded-l" />
                <div className="absolute -left-0.5 top-36 w-0.5 h-10 bg-zinc-700 rounded-l" />
                <div className="absolute -left-0.5 top-48 w-0.5 h-10 bg-zinc-700 rounded-l" />
                <div className="absolute -right-0.5 top-32 w-0.5 h-12 bg-zinc-700 rounded-r" />
              </div>

              {/* Footer */}
              <p className="text-[10px] text-zinc-600 mt-3 text-center">
                {t("preview_footer")}
              </p>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-zinc-800 bg-zinc-900/50 shrink-0">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
            >
              {t("cancel")}
            </Button>
            <Button
              type="submit"
              disabled={
                !hasSummary ||
                mediaValidationErrors.length > 0 ||
                isValidatingMedia
              }
              isLoading={isSubmitting}
              loadingText={
                scheduleMode === "scheduled" ? t("scheduling") : t("publishing")
              }
              className="min-w-[120px]"
            >
              {scheduleMode === "scheduled" ? (
                <>
                  <Clock className="w-4 h-4 mr-2" />
                  {t("schedule")}
                </>
              ) : (
                t("publish_now")
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
