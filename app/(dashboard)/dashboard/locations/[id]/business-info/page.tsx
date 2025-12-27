"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Save,
  Check,
  X,
  AlertTriangle,
  Phone,
  Globe,
  Clock,
  FileText,
  Building2,
  MapPin,
  Tag,
  Image as ImageIcon,
  Loader2,
  Upload,
  ChevronRight,
  ExternalLink,
  Eye,
  AlertCircle,
  Sparkles,
  Calendar,
  Camera,
  CheckCircle2,
  Info,
  Share2,
  Settings2
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { updateLocation, syncLocationToGoogle } from "@/app/actions/locations";
import { useServerAction } from "@/hooks/use-server-action";
import { 
  calculateProfileStrength, 
  getTopRecommendation,
  type TopRecommendation 
} from "@/lib/seo/profile-score";
import { HoursEditor } from "@/components/locations/hours-editor";
import { HoursTemplates } from "@/components/locations/hours-templates";
import { AIDescriptionGenerator } from "@/components/locations/ai-description-generator";
import { BusinessPreview } from "@/components/locations/business-preview";
import { SocialProfilesEditor, SocialProfilesDisplay, type SocialProfiles } from "@/components/locations/social-profiles-editor";
import { CategorySearch } from "@/components/locations/category-search";
import { MediaUploader } from "@/components/locations/media-uploader";
import { AttributesEditor } from "@/components/locations/attributes-editor";


// Form validation schema
const businessInfoSchema = z.object({
  // Safe fields (no re-verification needed)
  phone: z.string()
    .refine((val) => !val || /^\+?[\d\s\-()]{7,20}$/.test(val), {
      message: "Please enter a valid phone number"
    })
    .optional()
    .nullable(),
  websiteUrl: z.string()
    .url("Please enter a valid URL")
    .optional()
    .nullable()
    .or(z.literal("")),
  regularHours: z.object({
    periods: z.array(z.object({
      openDay: z.string().nullable().optional(),
      openTime: z.object({
        hours: z.number().min(0).max(23).optional(),
        minutes: z.number().min(0).max(59).optional(),
      }).nullable().optional(),
      closeDay: z.string().nullable().optional(),
      closeTime: z.object({
        hours: z.number().min(0).max(23).optional(),
        minutes: z.number().min(0).max(59).optional(),
      }).nullable().optional(),
    })).nullable().optional(),
  }).optional().nullable(),
  description: z.string()
    .max(750, "Description must be less than 750 characters")
    .optional()
    .nullable(),
  socialProfiles: z.object({
    facebook: z.string().url().optional().nullable(),
    instagram: z.string().url().optional().nullable(),
    linkedin: z.string().url().optional().nullable(),
    twitter: z.string().url().optional().nullable(),
    youtube: z.string().url().optional().nullable(),
    tiktok: z.string().url().optional().nullable(),
    pinterest: z.string().url().optional().nullable(),
  }).optional().nullable(),
  // Sensitive fields (may trigger re-verification)
  title: z.string().min(1, "Business name is required").optional().nullable(),
  primaryCategory: z.object({
    displayName: z.string(),
    categoryId: z.string(),
  }).optional().nullable(),
  storefrontAddress: z.object({
    regionCode: z.string().optional(),
    languageCode: z.string().optional(),
    postalCode: z.string().optional(),
    administrativeArea: z.string().optional(),
    locality: z.string().optional(),
    addressLines: z.array(z.string()).optional(),
  }).optional().nullable(),
});

type BusinessInfoFormData = z.infer<typeof businessInfoSchema>;

// Location data type
interface LocationData {
  id: string;
  locationName: string;
  primaryCategory: string | null;
  primaryCategoryId: string | null;
  additionalCategories: Array<{
    displayName: string;
    categoryId: string;
  }> | null;
  address: {
    addressLines?: string[] | null;
    locality?: string | null;
    administrativeArea?: string | null;
    postalCode?: string | null;
    regionCode?: string | null;
    languageCode?: string | null;
  } | null;
  phone: string | null;
  websiteUrl: string | null;
  regularHours: {
    periods?: Array<{
      openDay?: string | null;
      openTime?: { hours?: number; minutes?: number } | null;
      closeDay?: string | null;
      closeTime?: { hours?: number; minutes?: number } | null;
    }> | null;
  } | null;
  description: string | null;
  socialProfiles: SocialProfiles | null;
  averageRating?: string | null;
  totalReviewCount?: number | null;
  metadata: {
    logoUrl?: string | null;
    coverUrl?: string | null;
    mapsUri?: string | null;
  } | null;
  serviceArea?: {
    businessType?: string | null;
    places?: {
      placeInfos?: Array<{
        placeName?: string | null;
        placeId?: string | null;
      }> | null;
    } | null;
    regionCode?: string | null;
  } | null;
}

// Format time helper
function formatTime(time: { hours?: number; minutes?: number } | null | undefined): string {
  if (!time || typeof time.hours !== "number") return "";
  const h = time.hours;
  const m = time.minutes || 0;
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hour}:${m.toString().padStart(2, "0")} ${ampm}`;
}

// Get today's hours
function getTodayStatus(regularHours: LocationData["regularHours"]): { isOpen: boolean; text: string } {
  if (!regularHours?.periods || regularHours.periods.length === 0) {
    return { isOpen: false, text: "Hours not set" };
  }

  const days = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  const now = new Date();
  const today = days[now.getDay()];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  
  const todayPeriods = regularHours.periods.filter(p => p?.openDay === today);
  
  if (todayPeriods.length === 0) {
    return { isOpen: false, text: "Closed today" };
  }

  for (const period of todayPeriods) {
    const openMinutes = (period.openTime?.hours || 0) * 60 + (period.openTime?.minutes || 0);
    const closeMinutes = (period.closeTime?.hours || 0) * 60 + (period.closeTime?.minutes || 0);
    
    if (currentMinutes >= openMinutes && currentMinutes < closeMinutes) {
      return { isOpen: true, text: `Open · Closes ${formatTime(period.closeTime)}` };
    }
  }

  // Find next opening
  const nextPeriod = todayPeriods.find(p => {
    const openMinutes = (p.openTime?.hours || 0) * 60 + (p.openTime?.minutes || 0);
    return currentMinutes < openMinutes;
  });

  if (nextPeriod) {
    return { isOpen: false, text: `Closed · Opens ${formatTime(nextPeriod.openTime)}` };
  }

  return { isOpen: false, text: "Closed" };
}

// Loading skeleton
function BusinessInfoSkeleton() {
  return (
    <div className="min-h-screen bg-zinc-950 p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-[200px] w-full rounded-2xl" />
        <Skeleton className="h-[400px] w-full rounded-2xl" />
      </div>
    </div>
  );
}


export default function BusinessInfoPage() {
  const params = useParams();
  const router = useRouter();
  const locationId = params.id as string;

  const [location, setLocation] = useState<LocationData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [showPreview, setShowPreview] = useState(false);
  const [showUnsavedWarning, setShowUnsavedWarning] = useState(false);

  // ✅ NEW: Use Safe Action hooks
  const { execute: executeUpdate, isPending: isUpdating } = useServerAction(
    updateLocation,
    {
      successMessage: "Changes saved! Click 'Sync to Google' to publish.",
      showErrorToast: true,
    }
  );

  const { execute: executeSync, isPending: isSyncing } = useServerAction(
    syncLocationToGoogle,
    {
      successMessage: "Synced to Google! Changes are being reviewed and may take a few minutes to appear publicly.",
      showErrorToast: true,
    }
  );

  const form = useForm<BusinessInfoFormData>({
    resolver: zodResolver(businessInfoSchema),
    defaultValues: {
      phone: "",
      websiteUrl: "",
      regularHours: null,
      description: "",
      socialProfiles: null,
      title: "",
      primaryCategory: null,
      storefrontAddress: null,
    },
  });

  const { isDirty } = form.formState;

  // Unsaved changes warning
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // Fetch location data
  useEffect(() => {
    async function fetchLocation() {
      try {
        const response = await fetch(`/api/locations/${locationId}`);
        if (!response.ok) throw new Error("Location not found");
        const data = await response.json();
        setLocation(data);
        form.reset({
          phone: data.phone || "",
          websiteUrl: data.websiteUrl || "",
          regularHours: data.regularHours || null,
          description: data.description || "",
          socialProfiles: data.socialProfiles || null,
          // Sensitive fields
          title: data.locationName || "",
          // Show existing category even if categoryId is missing (from old syncs)
          primaryCategory: data.primaryCategory ? {
            displayName: data.primaryCategory,
            categoryId: data.primaryCategoryId || "",
          } : null,
          storefrontAddress: data.address || null,
        });
      } catch (error) {
        toast.error("Failed to load location data");
        router.push("/dashboard/locations");
      } finally {
        setIsLoading(false);
      }
    }
    fetchLocation();
  }, [locationId, form, router]);

  // Form submission
  const onSubmit = async (data: BusinessInfoFormData) => {
    const result = await executeUpdate({
      locationId,
      data: {
        phone: data.phone || null,
        websiteUrl: data.websiteUrl || null,
        regularHours: data.regularHours,
        description: data.description || null,
        socialProfiles: data.socialProfiles || null,
        // Sensitive fields
        title: data.title || null,
        primaryCategory: data.primaryCategory || null,
        storefrontAddress: data.storefrontAddress || null,
      },
    });

    if (result?.success) {
      // Update local state after successful save
      setLocation(prev => prev ? {
        ...prev,
        phone: data.phone || null,
        websiteUrl: data.websiteUrl || null,
        regularHours: data.regularHours ?? prev.regularHours ?? null,
        description: data.description || null,
        socialProfiles: data.socialProfiles || null,
        locationName: data.title || prev.locationName,
        primaryCategory: data.primaryCategory?.displayName || prev.primaryCategory,
        address: data.storefrontAddress || prev.address || null,
      } : null);
      form.reset(data);
    }
  };

  // Sync to Google
  const handleSyncToGoogle = async () => {
    // Save first if there are unsaved changes
    if (isDirty) {
      await form.handleSubmit(onSubmit)();
    }

    // Then sync to Google
    await executeSync({ locationId });
  };

  // Watch form values for live updates
  const watchedValues = form.watch();

  // Calculate profile strength
  const currentState = location ? {
    ...location,
    phone: watchedValues.phone || location.phone,
    websiteUrl: watchedValues.websiteUrl || location.websiteUrl,
    regularHours: watchedValues.regularHours || location.regularHours,
    description: watchedValues.description || location.description,
  } : null;

  const profileStrength = currentState ? calculateProfileStrength(currentState) : null;
  const topRecommendation = profileStrength ? getTopRecommendation(profileStrength.missingFields) : null;
  const todayStatus = currentState ? getTodayStatus(currentState.regularHours) : null;

  // Format address (supports Service Area Businesses)
  const formatAddress = (address: LocationData["address"], serviceArea?: LocationData["serviceArea"]) => {
    // Service Area Business (no physical address)
    if (serviceArea && !address) {
      if (serviceArea.businessType === "CUSTOMER_LOCATION_ONLY") {
        const places = serviceArea.places?.placeInfos;
        if (places?.length) {
          return `Serves: ${places.map(p => p.placeName).filter(Boolean).join(", ")}`;
        }
        return "Service Area Business";
      }
    }
    
    if (!address) return "No address";
    const parts = [address.locality, address.administrativeArea, address.regionCode].filter(Boolean);
    return parts.join(", ") || "No address";
  };

  // Character count
  const descLength = watchedValues.description?.length || 0;

  if (isLoading) return <BusinessInfoSkeleton />;
  if (!location) return null;

  // DEBUG: Log metadata to see what's being returned
  console.log("📸 [Business Info] Location metadata:", {
    locationId: location.id,
    locationName: location.locationName,
    metadata: location.metadata,
    logoUrl: location.metadata?.logoUrl,
    coverUrl: location.metadata?.coverUrl,
  });

  const firstLetter = location.locationName.charAt(0).toUpperCase();

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-zinc-950">
        {/* Unsaved Changes Dialog */}
        <AlertDialog open={showUnsavedWarning} onOpenChange={setShowUnsavedWarning}>
          <AlertDialogContent className="border-white/10 bg-zinc-900">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2 text-white">
                <AlertCircle className="h-5 w-5 text-amber-500" />
                Unsaved Changes
              </AlertDialogTitle>
              <AlertDialogDescription className="text-zinc-400">
                You have unsaved changes. What would you like to do?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel 
                onClick={() => router.back()}
                className="border-white/10 bg-zinc-800 text-white hover:bg-zinc-700"
              >
                Discard
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  form.handleSubmit(onSubmit)();
                  setShowUnsavedWarning(false);
                }}
                className="bg-primary text-white hover:bg-primary/90"
              >
                Save Changes
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Preview Modal */}
        <AnimatePresence>
          {showPreview && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
              onClick={() => setShowPreview(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md"
              >
                <BusinessPreview data={currentState!} />
                <Button
                  onClick={() => setShowPreview(false)}
                  className="mt-4 w-full bg-zinc-800 text-white hover:bg-zinc-700"
                >
                  Close Preview
                </Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            {/* ══════════════════════════════════════════════════════════
                PAGE HEADER (non-sticky)
            ══════════════════════════════════════════════════════════ */}
            <div className="mb-6">
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => isDirty ? setShowUnsavedWarning(true) : router.back()}
                  className="shrink-0 text-zinc-400 hover:text-white"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                <div className="min-w-0 flex-1">
                  <h1 className="truncate text-xl font-semibold text-white">
                    {location.locationName}
                  </h1>
                  <p className="text-sm text-zinc-500">{location.primaryCategory || "Business"}</p>
                </div>
              </div>
            </div>


            {/* ══════════════════════════════════════════════════════════
                MAIN CONTENT
            ══════════════════════════════════════════════════════════ */}
            <div className="mx-auto max-w-6xl">
              {/* ────────────────────────────────────────────────────────
                  HERO SECTION - Business Card Style
              ──────────────────────────────────────────────────────── */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="group/hero relative mb-6 overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-800"
              >
                {/* Cover Background */}
                <div className="absolute top-0 left-0 right-0 h-32">
                  {location.metadata?.coverUrl ? (
                    <img 
                      src={location.metadata.coverUrl} 
                      alt="" 
                      className="h-full w-full object-cover opacity-40"
                    />
                  ) : (
                    <div className="h-full w-full bg-gradient-to-br from-primary/20 via-primary/10 to-transparent" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent via-zinc-900/80 to-zinc-900" />
                </div>
                
                {/* Edit Cover Button - positioned at top right of hero */}
                <div className="absolute top-3 right-3 z-10 opacity-0 group-hover/hero:opacity-100 transition-opacity">
                  <MediaUploader
                    locationId={locationId}
                    category="COVER"
                    currentImageUrl={location.metadata?.coverUrl}
                    title="Upload Cover Photo"
                    description="Upload a cover photo for your business"
                    aspectRatio="video"
                    minWidth={1080}
                    minHeight={608}
                    trigger={
                      <button className="flex items-center gap-1.5 rounded-lg bg-black/50 backdrop-blur-sm border border-white/10 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-black/70 hover:text-white">
                        <Camera className="h-3 w-3" />
                        Edit Cover
                      </button>
                    }
                  />
                </div>

                {/* Content */}
                <div className="relative flex flex-col sm:flex-row gap-6 p-6 pt-16">
                  {/* Logo with Edit Button */}
                  <div className="shrink-0 relative group">
                    <div className="h-24 w-24 overflow-hidden rounded-2xl border-4 border-zinc-900 bg-zinc-800 shadow-xl ring-1 ring-white/10">
                      {location.metadata?.logoUrl ? (
                        <img 
                          src={location.metadata.logoUrl} 
                          alt={location.locationName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/30 to-primary/10">
                          <span className="text-3xl font-bold text-primary">{firstLetter}</span>
                        </div>
                      )}
                    </div>
                    {/* Edit Logo Button */}
                    <div className="absolute -bottom-1 -right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <MediaUploader
                        locationId={locationId}
                        category="LOGO"
                        currentImageUrl={location.metadata?.logoUrl}
                        title="Upload Logo"
                        description="Upload your business logo"
                        aspectRatio="square"
                        minWidth={250}
                        minHeight={250}
                        trigger={
                          <button className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-800 border border-zinc-700 text-zinc-400 hover:bg-zinc-700 hover:text-white">
                            <Camera className="h-3.5 w-3.5" />
                          </button>
                        }
                      />
                    </div>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <h2 className="text-xl font-bold text-white mb-1">{location.locationName}</h2>
                        <p className="text-sm text-zinc-400 mb-3">{location.primaryCategory || "Business"}</p>
                        
                        {/* Quick Info Pills */}
                        <div className="flex flex-wrap gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-800/80 px-3 py-1 text-xs text-zinc-300">
                            <MapPin className="h-3 w-3 text-zinc-500" />
                            {formatAddress(location.address, location.serviceArea)}
                          </span>
                          {todayStatus && (
                            <span className={cn(
                              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs",
                              todayStatus.isOpen 
                                ? "bg-emerald-500/10 text-emerald-400" 
                                : "bg-zinc-800/80 text-zinc-400"
                            )}>
                              <Clock className="h-3 w-3" />
                              {todayStatus.text}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Profile Score Badge */}
                      {profileStrength && (
                        <div className={cn(
                          "flex items-center gap-3 rounded-xl border px-4 py-2.5",
                          profileStrength.score >= 85 
                            ? "border-emerald-500/20 bg-emerald-500/10" 
                            : profileStrength.score >= 70 
                            ? "border-green-500/20 bg-green-500/10"
                            : profileStrength.score >= 50 
                            ? "border-yellow-500/20 bg-yellow-500/10"
                            : "border-red-500/20 bg-red-500/10"
                        )}>
                          <div className="text-right">
                            <p className="text-xs text-zinc-400">Profile Score</p>
                            <p className={cn(
                              "text-2xl font-bold",
                              profileStrength.score >= 85 ? "text-emerald-400" :
                              profileStrength.score >= 70 ? "text-green-400" :
                              profileStrength.score >= 50 ? "text-yellow-400" : "text-red-400"
                            )}>
                              {profileStrength.score}%
                            </p>
                          </div>
                          <div className="h-12 w-12">
                            <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                              <circle
                                cx="18" cy="18" r="16"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3"
                                className="text-zinc-800"
                              />
                              <circle
                                cx="18" cy="18" r="16"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3"
                                strokeDasharray={`${profileStrength.score} 100`}
                                strokeLinecap="round"
                                className={cn(
                                  profileStrength.score >= 85 ? "text-emerald-500" :
                                  profileStrength.score >= 70 ? "text-green-500" :
                                  profileStrength.score >= 50 ? "text-yellow-500" : "text-red-500"
                                )}
                              />
                            </svg>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Recommendation Banner */}
                    {topRecommendation && profileStrength && profileStrength.score < 100 && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="mt-4 flex items-center gap-3 rounded-lg bg-primary/10 border border-primary/20 px-4 py-2.5"
                      >
                        <Sparkles className="h-4 w-4 text-primary shrink-0" />
                        <p className="flex-1 text-sm text-zinc-300">
                          <span className="text-primary font-medium">{topRecommendation.action}:</span>{" "}
                          {topRecommendation.message}
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            const tabMap: Record<string, string> = {
                              'phone': 'contact',
                              'websiteUrl': 'contact',
                              'regularHours': 'hours',
                              'description': 'description',
                              'socialProfiles': 'social',
                            };
                            setActiveTab(tabMap[topRecommendation.targetId] || 'overview');
                          }}
                          className="shrink-0 text-primary hover:text-primary hover:bg-primary/10"
                        >
                          Fix Now
                          <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      </motion.div>
                    )}
                  </div>
                </div>
              </motion.div>


              {/* ────────────────────────────────────────────────────────
                  TABS SECTION
              ──────────────────────────────────────────────────────── */}
              <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                <TabsList className="w-full justify-start gap-1 rounded-xl border border-white/[0.06] bg-zinc-900/50 p-1.5">
                  <TabsTrigger 
                    value="overview" 
                    className="gap-2 rounded-lg data-[state=active]:bg-zinc-800 data-[state=active]:text-white"
                  >
                    <Building2 className="h-4 w-4" />
                    <span className="hidden sm:inline">Overview</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="contact" 
                    className="gap-2 rounded-lg data-[state=active]:bg-zinc-800 data-[state=active]:text-white"
                  >
                    <Phone className="h-4 w-4" />
                    <span className="hidden sm:inline">Contact</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="hours" 
                    className="gap-2 rounded-lg data-[state=active]:bg-zinc-800 data-[state=active]:text-white"
                  >
                    <Clock className="h-4 w-4" />
                    <span className="hidden sm:inline">Hours</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="description" 
                    className="gap-2 rounded-lg data-[state=active]:bg-zinc-800 data-[state=active]:text-white"
                  >
                    <FileText className="h-4 w-4" />
                    <span className="hidden sm:inline">Description</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="social" 
                    className="gap-2 rounded-lg data-[state=active]:bg-zinc-800 data-[state=active]:text-white"
                  >
                    <Share2 className="h-4 w-4" />
                    <span className="hidden sm:inline">Social</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="attributes" 
                    className="gap-2 rounded-lg data-[state=active]:bg-zinc-800 data-[state=active]:text-white"
                  >
                    <Settings2 className="h-4 w-4" />
                    <span className="hidden sm:inline">Attributes</span>
                  </TabsTrigger>
                </TabsList>

                {/* ═══════════════════════════════════════════════════════
                    TAB: OVERVIEW
                ═══════════════════════════════════════════════════════ */}
                <TabsContent value="overview" className="mt-6 space-y-6">
                  {/* Editable Fields Summary */}
                  <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
                    {/* Phone */}
                    <div 
                      onClick={() => setActiveTab("contact")}
                      className="cursor-pointer rounded-xl border border-white/[0.06] bg-zinc-900/50 p-4 transition-all hover:border-primary/30 hover:bg-zinc-900"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 text-zinc-500">
                          <Phone className="h-4 w-4" />
                          <span className="text-xs uppercase tracking-wider">Phone</span>
                        </div>
                        {watchedValues.phone ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-amber-500" />
                        )}
                      </div>
                      <p className={cn(
                        "font-medium truncate",
                        watchedValues.phone ? "text-white" : "text-zinc-600"
                      )}>
                        {watchedValues.phone || "Click to add"}
                      </p>
                    </div>

                    {/* Website */}
                    <div 
                      onClick={() => setActiveTab("contact")}
                      className="cursor-pointer rounded-xl border border-white/[0.06] bg-zinc-900/50 p-4 transition-all hover:border-primary/30 hover:bg-zinc-900"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 text-zinc-500">
                          <Globe className="h-4 w-4" />
                          <span className="text-xs uppercase tracking-wider">Website</span>
                        </div>
                        {watchedValues.websiteUrl ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-amber-500" />
                        )}
                      </div>
                      <p className={cn(
                        "font-medium truncate",
                        watchedValues.websiteUrl ? "text-white" : "text-zinc-600"
                      )}>
                        {watchedValues.websiteUrl || "Click to add"}
                      </p>
                    </div>

                    {/* Hours */}
                    <div 
                      onClick={() => setActiveTab("hours")}
                      className="cursor-pointer rounded-xl border border-white/[0.06] bg-zinc-900/50 p-4 transition-all hover:border-primary/30 hover:bg-zinc-900"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 text-zinc-500">
                          <Clock className="h-4 w-4" />
                          <span className="text-xs uppercase tracking-wider">Hours</span>
                        </div>
                        {watchedValues.regularHours?.periods?.length ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-amber-500" />
                        )}
                      </div>
                      <p className={cn(
                        "font-medium truncate",
                        watchedValues.regularHours?.periods?.length ? "text-white" : "text-zinc-600"
                      )}>
                        {todayStatus?.text || "Click to set"}
                      </p>
                    </div>

                    {/* Description */}
                    <div 
                      onClick={() => setActiveTab("description")}
                      className="cursor-pointer rounded-xl border border-white/[0.06] bg-zinc-900/50 p-4 transition-all hover:border-primary/30 hover:bg-zinc-900"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 text-zinc-500">
                          <FileText className="h-4 w-4" />
                          <span className="text-xs uppercase tracking-wider">Description</span>
                        </div>
                        {descLength >= 50 ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-amber-500" />
                        )}
                      </div>
                      <p className={cn(
                        "font-medium truncate",
                        descLength > 0 ? "text-white" : "text-zinc-600"
                      )}>
                        {descLength > 0 ? `${descLength} characters` : "Click to add"}
                      </p>
                    </div>

                    {/* Social Profiles */}
                    <div 
                      onClick={() => setActiveTab("social")}
                      className="cursor-pointer rounded-xl border border-white/[0.06] bg-zinc-900/50 p-4 transition-all hover:border-primary/30 hover:bg-zinc-900"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 text-zinc-500">
                          <Share2 className="h-4 w-4" />
                          <span className="text-xs uppercase tracking-wider">Social</span>
                        </div>
                        {Object.values(watchedValues.socialProfiles || {}).some(Boolean) ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-amber-500" />
                        )}
                      </div>
                      <p className={cn(
                        "font-medium truncate",
                        Object.values(watchedValues.socialProfiles || {}).some(Boolean) ? "text-white" : "text-zinc-600"
                      )}>
                        {Object.values(watchedValues.socialProfiles || {}).filter(Boolean).length > 0 
                          ? `${Object.values(watchedValues.socialProfiles || {}).filter(Boolean).length} connected`
                          : "Click to add"}
                      </p>
                    </div>
                  </div>

                  {/* Sensitive Fields (May Trigger Re-verification) */}
                  <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">
                    <div className="flex items-start gap-3 mb-4">
                      <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-sm font-medium text-amber-400">Sensitive Information</h4>
                        <p className="text-xs text-zinc-400 mt-1">
                          Changes to these fields may trigger Google re-verification. Your listing might be temporarily suspended during review.
                        </p>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      {/* Business Name */}
                      <FormField
                        control={form.control}
                        name="title"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs text-zinc-400">Business Name</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Your Business Name"
                                className="h-10 border-amber-500/20 bg-zinc-900/50 text-white placeholder:text-zinc-600 focus-visible:border-amber-500"
                                {...field}
                                value={field.value || ""}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Address Fields */}
                      <div className="grid gap-3 sm:grid-cols-2">
                        <FormField
                          control={form.control}
                          name="storefrontAddress.addressLines"
                          render={({ field }) => (
                            <FormItem className="sm:col-span-2">
                              <FormLabel className="text-xs text-zinc-400">Street Address</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="123 Business Street"
                                  className="h-10 border-amber-500/20 bg-zinc-900/50 text-white placeholder:text-zinc-600 focus-visible:border-amber-500"
                                  value={field.value?.[0] || ""}
                                  onChange={(e) => field.onChange([e.target.value])}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="storefrontAddress.locality"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs text-zinc-400">City</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Dubai"
                                  className="h-10 border-amber-500/20 bg-zinc-900/50 text-white placeholder:text-zinc-600 focus-visible:border-amber-500"
                                  {...field}
                                  value={field.value || ""}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="storefrontAddress.administrativeArea"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs text-zinc-400">State/Emirate</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Dubai"
                                  className="h-10 border-amber-500/20 bg-zinc-900/50 text-white placeholder:text-zinc-600 focus-visible:border-amber-500"
                                  {...field}
                                  value={field.value || ""}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="storefrontAddress.postalCode"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs text-zinc-400">Postal Code</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="12345"
                                  className="h-10 border-amber-500/20 bg-zinc-900/50 text-white placeholder:text-zinc-600 focus-visible:border-amber-500"
                                  {...field}
                                  value={field.value || ""}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="storefrontAddress.regionCode"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs text-zinc-400">Country Code</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="AE"
                                  className="h-10 border-amber-500/20 bg-zinc-900/50 text-white placeholder:text-zinc-600 focus-visible:border-amber-500"
                                  {...field}
                                  value={field.value || ""}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Category */}
                      <FormField
                        control={form.control}
                        name="primaryCategory"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs text-zinc-400">Primary Category</FormLabel>
                            <FormControl>
                              <CategorySearch
                                value={field.value}
                                onChange={field.onChange}
                                regionCode={location.address?.regionCode || "AE"}
                                languageCode="en"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Additional Categories Section */}
                      <div className="col-span-full">
                        <div className="flex items-center justify-between mb-2">
                          <label className="text-xs text-zinc-400">Additional Categories</label>
                          {location.metadata?.mapsUri && (
                            <a 
                              href={location.metadata.mapsUri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-orange-400/80 hover:text-orange-400 flex items-center gap-1 transition-colors"
                            >
                              <ExternalLink className="h-3 w-3" />
                              Edit in Google
                            </a>
                          )}
                        </div>
                        
                        {location.additionalCategories && location.additionalCategories.length > 0 ? (
                          <>
                            <div className="flex flex-wrap gap-2">
                              {location.additionalCategories.map((cat, index) => (
                                <span 
                                  key={index}
                                  className="inline-flex items-center gap-1.5 rounded-full bg-zinc-800 border border-white/10 px-3 py-1.5 text-sm text-zinc-300"
                                >
                                  <Tag className="h-3 w-3 text-zinc-500" />
                                  {cat.displayName}
                                </span>
                              ))}
                            </div>
                            <p className="text-xs text-zinc-600 mt-2">
                              Additional categories help customers find your business in more searches.
                            </p>
                          </>
                        ) : (
                          <div className="rounded-lg border border-dashed border-zinc-700 bg-zinc-800/30 p-4">
                            <p className="text-sm text-zinc-400">
                              No additional categories set. Adding more categories can help customers find your business.
                            </p>
                            {location.metadata?.mapsUri && (
                              <a 
                                href={location.metadata.mapsUri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 mt-2 text-sm text-orange-400/80 hover:text-orange-400 transition-colors"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                Add categories in Google Business Profile
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </TabsContent>


                {/* ═══════════════════════════════════════════════════════
                    TAB: CONTACT
                ═══════════════════════════════════════════════════════ */}
                <TabsContent value="contact" className="mt-6">
                  <div className="rounded-xl border border-white/[0.06] bg-zinc-900/50 p-6">
                    <h3 className="text-lg font-semibold text-white mb-6">Contact Information</h3>
                    
                    <div className="grid gap-6 sm:grid-cols-2">
                      {/* Phone */}
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2 text-zinc-400">
                              <Phone className="h-4 w-4" />
                              Phone Number
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="tel"
                                placeholder="+971 50 123 4567"
                                className="h-12 border-white/10 bg-zinc-800/50 text-white placeholder:text-zinc-600 focus-visible:border-primary"
                                {...field}
                                value={field.value || ""}
                              />
                            </FormControl>
                            <FormDescription className="text-zinc-600">
                              Include country code for international calls
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Website */}
                      <FormField
                        control={form.control}
                        name="websiteUrl"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2 text-zinc-400">
                              <Globe className="h-4 w-4" />
                              Website URL
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="url"
                                placeholder="https://example.com"
                                className="h-12 border-white/10 bg-zinc-800/50 text-white placeholder:text-zinc-600 focus-visible:border-primary"
                                {...field}
                                value={field.value || ""}
                              />
                            </FormControl>
                            <FormDescription className="text-zinc-600">
                              Your business website or booking page
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </TabsContent>

                {/* ═══════════════════════════════════════════════════════
                    TAB: HOURS
                ═══════════════════════════════════════════════════════ */}
                <TabsContent value="hours" className="mt-6">
                  <div className="rounded-xl border border-white/[0.06] bg-zinc-900/50 p-6">
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-lg font-semibold text-white">Business Hours</h3>
                        <p className="text-sm text-zinc-500 mt-1">Set when your business is open</p>
                      </div>
                      <HoursTemplates
                        onApply={(periods) => {
                          form.setValue("regularHours", { periods }, { shouldDirty: true });
                          toast.success("Template applied!");
                        }}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="regularHours"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <HoursEditor
                              value={field.value ?? null}
                              onChange={(value) => field.onChange(value)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </TabsContent>


                {/* ═══════════════════════════════════════════════════════
                    TAB: DESCRIPTION
                ═══════════════════════════════════════════════════════ */}
                <TabsContent value="description" className="mt-6">
                  <div className="rounded-xl border border-white/[0.06] bg-zinc-900/50 p-6">
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-lg font-semibold text-white">Business Description</h3>
                        <p className="text-sm text-zinc-500 mt-1">Tell customers about your business</p>
                      </div>
                      <AIDescriptionGenerator
                        locationId={locationId}
                        currentDescription={watchedValues.description || ""}
                        onApply={(desc) => form.setValue("description", desc, { shouldDirty: true })}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Textarea
                              placeholder="Describe what makes your business special, the services you offer, and why customers should choose you..."
                              className={cn(
                                "min-h-[200px] resize-none border-white/10 bg-zinc-800/50 text-white placeholder:text-zinc-600 focus-visible:border-primary",
                                descLength > 700 && "border-yellow-500/50",
                                descLength > 740 && "border-red-500/50"
                              )}
                              {...field}
                              value={field.value || ""}
                            />
                          </FormControl>
                          <div className="flex items-center justify-between mt-2">
                            <FormDescription className={cn(
                              descLength === 0 && "text-zinc-600",
                              descLength > 0 && descLength < 50 && "text-amber-500",
                              descLength >= 50 && descLength <= 700 && "text-emerald-500",
                              descLength > 700 && descLength <= 740 && "text-yellow-500",
                              descLength > 740 && "text-red-500"
                            )}>
                              {descLength === 0 && "Add a description to improve your local SEO"}
                              {descLength > 0 && descLength < 50 && "⚠️ Too short - aim for at least 50 characters"}
                              {descLength >= 50 && descLength <= 700 && "✓ Good length"}
                              {descLength > 700 && descLength <= 740 && "⚠️ Getting close to the limit"}
                              {descLength > 740 && "⚠️ Almost at maximum length"}
                            </FormDescription>
                            <span className={cn(
                              "text-sm tabular-nums",
                              descLength <= 700 ? "text-zinc-500" : 
                              descLength <= 740 ? "text-yellow-500" : "text-red-500"
                            )}>
                              {descLength}/750
                            </span>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Tips */}
                    <div className="mt-6 rounded-lg bg-zinc-800/30 p-4">
                      <h4 className="text-sm font-medium text-zinc-300 mb-2">💡 Tips for a great description</h4>
                      <ul className="text-sm text-zinc-500 space-y-1">
                        <li>• Include your main products or services</li>
                        <li>• Mention what makes you unique</li>
                        <li>• Add your location for local SEO</li>
                        <li>• Include a call-to-action</li>
                      </ul>
                    </div>
                  </div>
                </TabsContent>

                {/* ═══════════════════════════════════════════════════════
                    TAB: SOCIAL PROFILES
                ═══════════════════════════════════════════════════════ */}
                <TabsContent value="social" className="mt-6">
                  <div className="rounded-xl border border-white/[0.06] bg-zinc-900/50 p-6">
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-lg font-semibold text-white">Social Media Profiles</h3>
                        <p className="text-sm text-zinc-500 mt-1">Connect your social accounts to your Google Business Profile</p>
                      </div>
                    </div>

                    <FormField
                      control={form.control}
                      name="socialProfiles"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <SocialProfilesEditor
                              value={field.value || null}
                              onChange={field.onChange}
                              locationId={locationId}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Tips */}
                    <div className="mt-6 rounded-lg bg-zinc-800/30 p-4">
                      <h4 className="text-sm font-medium text-zinc-300 mb-2">💡 Why add social profiles?</h4>
                      <ul className="text-sm text-zinc-500 space-y-1">
                        <li>• Increases brand visibility on Google Search & Maps</li>
                        <li>• Your latest social posts may appear on your listing</li>
                        <li>• Builds trust with potential customers</li>
                        <li>• Improves local SEO ranking</li>
                      </ul>
                    </div>

                    {/* Supported Platforms Info */}
                    <div className="mt-4 flex items-start gap-3 rounded-lg bg-primary/5 border border-primary/10 p-4">
                      <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                      <div className="text-sm text-zinc-400">
                        <p className="font-medium text-primary mb-1">Supported Platforms</p>
                        <p>Google supports one link per platform: Facebook, Instagram, LinkedIn, X (Twitter), YouTube, TikTok, and Pinterest.</p>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* ═══════════════════════════════════════════════════════
                    TAB: ATTRIBUTES
                ═══════════════════════════════════════════════════════ */}
                <TabsContent value="attributes" className="mt-6">
                  <div className="rounded-xl border border-white/[0.06] bg-zinc-900/50 p-6">
                    <AttributesEditor
                      locationId={locationId}
                      categoryId={location.primaryCategoryId || null}
                      regionCode={location.address?.regionCode || "AE"}
                    />
                  </div>
                </TabsContent>
              </Tabs>
            </div>

            {/* ══════════════════════════════════════════════════════════
                FLOATING ACTION BAR
            ══════════════════════════════════════════════════════════ */}
            <AnimatePresence>
              {isDirty && (
                <motion.div
                  initial={{ y: 100, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 100, opacity: 0 }}
                  className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50"
                >
                  <div className="flex items-center gap-3 rounded-full border border-zinc-700 bg-zinc-900/95 backdrop-blur-xl px-4 py-2.5 shadow-2xl shadow-black/50">
                    <Badge className="border-amber-500/30 bg-amber-500/10 text-amber-400">
                      Unsaved changes
                    </Badge>
                    <div className="h-4 w-px bg-zinc-700" />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowPreview(true)}
                      className="gap-1.5 text-zinc-400 hover:text-white"
                    >
                      <Eye className="h-4 w-4" />
                      Preview
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isSyncing}
                      onClick={handleSyncToGoogle}
                      className="gap-1.5 text-zinc-400 hover:text-white"
                    >
                      {isSyncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                      Sync
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={isUpdating || isSyncing}
                      className="gap-1.5 bg-primary text-white hover:bg-primary/90"
                    >
                      {isUpdating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      Save
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </Form>
      </div>
    </TooltipProvider>
  );
}
