"use client";

import { useEffect, useState, useTransition } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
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
  ExternalLink
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { updateLocationAction, syncToGoogleAction } from "@/app/actions/locations";
import { 
  calculateProfileStrength, 
  getActionableMessage,
  getTopRecommendation,
  getBasicInfoStatus,
  getContactStatus,
  getMediaStatus,
  type SectionStatus,
  type TopRecommendation 
} from "@/lib/seo/profile-score";
import { HoursEditor } from "@/components/locations/hours-editor";

// Form validation schema
const businessInfoSchema = z.object({
  phone: z.string().optional().nullable(),
  websiteUrl: z.string().url("Please enter a valid URL").optional().nullable().or(z.literal("")),
  regularHours: z.any().optional().nullable(),
  description: z.string().max(750, "Description must be less than 750 characters").optional().nullable(),
});

type BusinessInfoFormData = z.infer<typeof businessInfoSchema>;

// Location data type
interface LocationData {
  id: string;
  locationName: string;
  primaryCategory: string | null;
  address: {
    addressLines?: string[] | null;
    locality?: string | null;
    administrativeArea?: string | null;
    regionCode?: string | null;
  } | null;
  phone: string | null;
  websiteUrl: string | null;
  regularHours: {
    periods?: Array<unknown> | null;
  } | null;
  description: string | null;
  metadata: {
    logoUrl?: string | null;
    coverUrl?: string | null;
    mapsUri?: string | null;
  } | null;
}

// Status indicator component
function FieldStatus({ hasData }: { hasData: boolean }) {
  return hasData ? (
    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500/20">
      <Check className="w-3 h-3 text-emerald-500" />
    </span>
  ) : (
    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-500/20">
      <X className="w-3 h-3 text-red-500" />
    </span>
  );
}

// Section Status Badge Component
function SectionStatusBadge({ status }: { status: SectionStatus }) {
  return (
    <Badge 
      variant="outline" 
      className={cn(
        "font-medium border-0",
        status.bgColor,
        status.color
      )}
    >
      {status.status === 'complete' && <Check className="w-3 h-3 mr-1" />}
      {status.status === 'needs-improvement' && <AlertTriangle className="w-3 h-3 mr-1" />}
      {status.status === 'missing' && <X className="w-3 h-3 mr-1" />}
      {status.label}
    </Badge>
  );
}

// Action Button for missing fields - scrolls to the target input
function ActionButton({ 
  action, 
  targetId, 
  onClick 
}: { 
  action: string; 
  targetId: string;
  onClick?: () => void;
}) {
  const handleClick = () => {
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      // Focus the input if it's focusable
      setTimeout(() => {
        const input = element.querySelector('input, textarea');
        if (input instanceof HTMLElement) {
          input.focus();
        }
      }, 500);
    }
    onClick?.();
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleClick}
      className="h-7 px-2 text-xs text-primary hover:text-primary hover:bg-primary/10"
    >
      {action}
      <ChevronRight className="w-3 h-3 ml-1" />
    </Button>
  );
}

// Recommended Action Component - Shows single most important action
function RecommendedAction({ 
  recommendation,
  onAction 
}: { 
  recommendation: TopRecommendation;
  onAction?: () => void;
}) {
  const handleClick = () => {
    const element = document.getElementById(recommendation.targetId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => {
        const input = element.querySelector('input, textarea');
        if (input instanceof HTMLElement) {
          input.focus();
        }
      }, 500);
    }
    onAction?.();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -5 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-between gap-4 rounded-lg border border-primary/20 bg-primary/5 p-4"
    >
      <div className="flex-1">
        <p className="text-sm font-medium text-white mb-1">
          {recommendation.message}
        </p>
        <p className="text-xs text-primary/70">
          {recommendation.impact}
        </p>
      </div>
      <Button
        type="button"
        size="sm"
        onClick={handleClick}
        className="gap-1.5 bg-primary text-white hover:bg-primary/90 shadow-[0_0_10px_rgba(255,107,0,0.15)]"
      >
        {recommendation.action}
        <ChevronRight className="w-3.5 h-3.5" />
      </Button>
    </motion.div>
  );
}

// Loading skeleton
function BusinessInfoSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-10 w-32" />
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Skeleton className="h-[400px] rounded-xl" />
        <Skeleton className="h-[400px] rounded-xl" />
        <Skeleton className="h-[300px] rounded-xl md:col-span-2" />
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
  const [isPending, startTransition] = useTransition();
  const [isSyncing, setIsSyncing] = useState(false);

  const form = useForm<BusinessInfoFormData>({
    resolver: zodResolver(businessInfoSchema),
    defaultValues: {
      phone: "",
      websiteUrl: "",
      regularHours: null,
      description: "",
    },
  });

  // Fetch location data
  useEffect(() => {
    async function fetchLocation() {
      try {
        const response = await fetch(`/api/locations/${locationId}`);
        if (!response.ok) {
          throw new Error("Location not found");
        }
        const data = await response.json();
        setLocation(data);
        
        // Set form values
        form.reset({
          phone: data.phone || "",
          websiteUrl: data.websiteUrl || "",
          regularHours: data.regularHours || null,
          description: data.description || "",
        });
      } catch (error) {
        console.error("Error fetching location:", error);
        toast.error("Failed to load location data");
        router.push("/dashboard/locations");
      } finally {
        setIsLoading(false);
      }
    }

    fetchLocation();
  }, [locationId, form, router]);

  // Handle form submission (Save to DB)
  const onSubmit = (data: BusinessInfoFormData) => {
    startTransition(async () => {
      try {
        const result = await updateLocationAction(locationId, {
          phone: data.phone || null,
          websiteUrl: data.websiteUrl || null,
          regularHours: data.regularHours,
          description: data.description || null,
        });

        if (result.success) {
          toast.success("Changes saved locally", {
            description: "Click 'Sync to Google' to push changes to your Google listing"
          });
          // Update local state
          setLocation(prev => prev ? {
            ...prev,
            phone: data.phone || null,
            websiteUrl: data.websiteUrl || null,
            regularHours: data.regularHours,
            description: data.description || null,
          } : null);
        } else {
          toast.error(result.error || "Failed to save");
        }
      } catch (error) {
        console.error("Error updating location:", error);
        toast.error("An unexpected error occurred");
      }
    });
  };

  // Handle Sync to Google
  const handleSyncToGoogle = async () => {
    setIsSyncing(true);
    try {
      const result = await syncToGoogleAction(locationId);
      
      if (result.success) {
        toast.success("Synced to Google!", {
          description: "Your changes are now live on Google Business Profile"
        });
      } else {
        toast.error(result.error || "Failed to sync to Google");
      }
    } catch (error) {
      console.error("Error syncing to Google:", error);
      toast.error("Failed to sync to Google");
    } finally {
      setIsSyncing(false);
    }
  };

  // Watch form values for status indicators - must be at top level of component
  const watchedValues = form.watch();

  // Calculate profile strength and section statuses
  const profileStrength = location ? calculateProfileStrength(location) : null;
  const actionableMessage = profileStrength ? getActionableMessage(profileStrength.score, profileStrength.missingFields) : "";
  
  // Get the single most important recommendation
  const topRecommendation = profileStrength ? getTopRecommendation(profileStrength.missingFields) : null;
  
  // Calculate section statuses based on current form values + location data
  const currentLocationState = location ? {
    ...location,
    phone: watchedValues.phone || location.phone,
    websiteUrl: watchedValues.websiteUrl || location.websiteUrl,
    regularHours: watchedValues.regularHours || location.regularHours,
    description: watchedValues.description || location.description,
  } : null;
  const basicInfoStatus = currentLocationState ? getBasicInfoStatus(currentLocationState) : null;
  const contactStatus = currentLocationState ? getContactStatus(currentLocationState) : null;
  const mediaStatus = location ? getMediaStatus(location) : null; // Media is not editable from here

  // Format address for display
  const formatAddress = (address: LocationData["address"]) => {
    if (!address) return "Not set";
    const parts = [
      ...(address.addressLines || []),
      address.locality,
      address.administrativeArea,
      address.regionCode,
    ].filter(Boolean);
    return parts.join(", ") || "Not set";
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-6">
        <BusinessInfoSkeleton />
      </div>
    );
  }

  if (!location || !basicInfoStatus || !contactStatus || !mediaStatus) {
    return null;
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-4">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => router.back()}
                className="text-zinc-400 hover:text-white"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  Business Information
                </h1>
                <p className="text-sm text-zinc-400">
                  {location.locationName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isSyncing || isPending}
                onClick={handleSyncToGoogle}
                className="gap-2 border-white/10 bg-zinc-800/50 text-white hover:bg-zinc-700/50"
              >
                {isSyncing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {isSyncing ? "Syncing..." : "Sync to Google"}
              </Button>
              
              <Button
                type="submit"
                disabled={isPending || isSyncing}
                className="gap-2 bg-primary text-white shadow-[0_0_15px_rgba(255,107,0,0.2)] transition-all hover:bg-primary/90 hover:shadow-[0_0_25px_rgba(255,107,0,0.4)]"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </motion.div>

          {/* Profile Strength Bar - Enhanced */}
          {profileStrength && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="rounded-xl border border-white/10 bg-zinc-900/50 p-5 backdrop-blur-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
                <div>
                  <h3 className="text-base font-semibold text-white mb-1">Profile Strength</h3>
                  <p className="text-sm text-zinc-400">{actionableMessage}</p>
                </div>
                <div className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold",
                  profileStrength.score >= 85 ? "bg-emerald-500/20 text-emerald-400" :
                  profileStrength.score >= 70 ? "bg-green-500/20 text-green-400" :
                  profileStrength.score >= 50 ? "bg-yellow-500/20 text-yellow-400" : "bg-red-500/20 text-red-400"
                )}>
                  <span className="text-lg">{profileStrength.score}%</span>
                  <span className="text-xs opacity-80">· {profileStrength.status.label}</span>
                </div>
              </div>
              <div className="h-2.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${profileStrength.score}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className={cn(
                    "h-full rounded-full transition-all",
                    profileStrength.score >= 85 ? "bg-gradient-to-r from-emerald-600 to-emerald-400" :
                    profileStrength.score >= 70 ? "bg-gradient-to-r from-green-600 to-green-400" :
                    profileStrength.score >= 50 ? "bg-gradient-to-r from-yellow-600 to-yellow-400" : "bg-gradient-to-r from-red-600 to-red-400"
                  )}
                />
              </div>
              
              {/* Quick Actions for Missing Fields */}
              {profileStrength.missingFields.length > 0 && (
                <div className="mt-4 pt-4 border-t border-white/5">
                  <p className="text-xs text-zinc-500 mb-2">Quick actions:</p>
                  <div className="flex flex-wrap gap-2">
                    {profileStrength.missingFields.slice(0, 4).map((field) => {
                      const targetMap: Record<string, string> = {
                        'Phone Number': 'phone',
                        'Website URL': 'websiteUrl',
                        'Business Hours': 'regularHours',
                        'Description': 'description',
                        'Logo': 'media-logo',
                        'Cover Photo': 'media-cover',
                      };
                      return (
                        <ActionButton
                          key={field}
                          action={`Add ${field}`}
                          targetId={targetMap[field] || field.toLowerCase()}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* Recommended Action - Single Most Important */}
          {topRecommendation && profileStrength && profileStrength.score < 100 && (
            <RecommendedAction recommendation={topRecommendation} />
          )}

          {/* Grid Layout - Increased gap for better breathing room */}
          <div className="grid gap-8 md:grid-cols-2">
            {/* Basic Info Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              {/* Section Card: Stronger border + subtle shadow for prominence */}
              <Card className="border-white/[0.12] bg-zinc-900/60 backdrop-blur-sm shadow-lg shadow-black/20 hover:border-white/[0.18] transition-colors">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between mb-1">
                    {/* Section title: Largest text, clear visual anchor */}
                    <CardTitle className="flex items-center gap-2.5 text-lg font-semibold text-white">
                      <Building2 className="h-5 w-5 text-primary" />
                      Basic Information
                    </CardTitle>
                    <SectionStatusBadge status={basicInfoStatus} />
                  </div>
                  {/* Subtitle: Secondary, lighter weight */}
                  <CardDescription className="flex items-center justify-between text-zinc-500 text-sm">
                    <span>{basicInfoStatus.reason}</span>
                    {basicInfoStatus.missingItems.length > 0 && (
                      <div className="flex gap-1">
                        {basicInfoStatus.missingItems.map((item) => (
                          <ActionButton
                            key={item.field}
                            action={item.action}
                            targetId={item.targetId}
                          />
                        ))}
                      </div>
                    )}
                  </CardDescription>
                </CardHeader>
                {/* Card Content: Increased spacing between fields */}
                <CardContent className="space-y-5 pt-2">
                  {/* Business Name - Read Only */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      {/* Field labels: Smaller than section title, subtle */}
                      <FormLabel className="text-sm text-zinc-400">Business Name</FormLabel>
                      <FieldStatus hasData={!!location.locationName} />
                    </div>
                    <Input
                      value={location.locationName}
                      disabled
                      className="border-white/10 bg-zinc-800/50 text-zinc-400"
                    />
                  </div>

                  {/* Category - Read Only */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <FormLabel className="text-sm text-zinc-400">
                        <Tag className="inline h-3.5 w-3.5 mr-1.5 opacity-70" />
                        Category
                      </FormLabel>
                      <FieldStatus hasData={!!location.primaryCategory} />
                    </div>
                    <Input
                      value={location.primaryCategory || "Not set"}
                      disabled
                      className="border-white/10 bg-zinc-800/50 text-zinc-400"
                    />
                  </div>

                  {/* Address - Read Only */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <FormLabel className="text-sm text-zinc-400">
                        <MapPin className="inline h-3.5 w-3.5 mr-1.5 opacity-70" />
                        Address
                      </FormLabel>
                      <FieldStatus hasData={!!location.address} />
                    </div>
                    <Input
                      value={formatAddress(location.address)}
                      disabled
                      className="border-white/10 bg-zinc-800/50 text-zinc-400"
                    />
                  </div>

                  {/* Description - Editable */}
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem id="description" className="pt-2">
                        <div className="flex items-center gap-2">
                          <FormLabel className="text-sm text-zinc-400">
                            <FileText className="inline h-3.5 w-3.5 mr-1.5 opacity-70" />
                            Description
                          </FormLabel>
                          <FieldStatus hasData={!!watchedValues.description} />
                        </div>
                        <FormControl>
                          <Textarea
                            placeholder="Describe your business..."
                            className="min-h-[100px] border-white/10 bg-zinc-800/50 text-white placeholder:text-zinc-500 focus-visible:border-primary focus-visible:ring-primary/50"
                            {...field}
                            value={field.value || ""}
                          />
                        </FormControl>
                        <FormDescription className="text-zinc-500">
                          {(watchedValues.description?.length || 0)}/750 characters
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </motion.div>

            {/* Contact & Operations Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
            >
              {/* Section Card: Matching prominence with Basic Info */}
              <Card className="border-white/[0.12] bg-zinc-900/60 backdrop-blur-sm shadow-lg shadow-black/20 hover:border-white/[0.18] transition-colors">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between mb-1">
                    <CardTitle className="flex items-center gap-2.5 text-lg font-semibold text-white">
                      <Phone className="h-5 w-5 text-primary" />
                      Contact & Operations
                    </CardTitle>
                    <SectionStatusBadge status={contactStatus} />
                  </div>
                  <CardDescription className="flex items-center justify-between text-zinc-500 text-sm">
                    <span>{contactStatus.reason}</span>
                    {contactStatus.missingItems.length > 0 && (
                      <div className="flex gap-1">
                        {contactStatus.missingItems.map((item) => (
                          <ActionButton
                            key={item.field}
                            action={item.action}
                            targetId={item.targetId}
                          />
                        ))}
                      </div>
                    )}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5 pt-2">
                  {/* Phone Number */}
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem id="phone">
                        <div className="flex items-center gap-2">
                          <FormLabel className="text-sm text-zinc-400">
                            <Phone className="inline h-3.5 w-3.5 mr-1.5 opacity-70" />
                            Phone Number
                          </FormLabel>
                          <FieldStatus hasData={!!watchedValues.phone} />
                        </div>
                        <FormControl>
                          <Input
                            type="tel"
                            placeholder="+971 50 123 4567"
                            className="border-white/10 bg-zinc-800/50 text-white placeholder:text-zinc-500 focus-visible:border-primary focus-visible:ring-primary/50"
                            {...field}
                            value={field.value || ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Website URL */}
                  <FormField
                    control={form.control}
                    name="websiteUrl"
                    render={({ field }) => (
                      <FormItem id="websiteUrl">
                        <div className="flex items-center gap-2">
                          <FormLabel className="text-sm text-zinc-400">
                            <Globe className="inline h-3.5 w-3.5 mr-1.5 opacity-70" />
                            Website URL
                          </FormLabel>
                          <FieldStatus hasData={!!watchedValues.websiteUrl} />
                        </div>
                        <FormControl>
                          <Input
                            type="url"
                            placeholder="https://example.com"
                            className="border-white/10 bg-zinc-800/50 text-white placeholder:text-zinc-500 focus-visible:border-primary focus-visible:ring-primary/50"
                            {...field}
                            value={field.value || ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Regular Hours - Visual Editor */}
                  <FormField
                    control={form.control}
                    name="regularHours"
                    render={({ field }) => (
                      <FormItem id="regularHours" className="pt-2">
                        <div className="flex items-center gap-2">
                          <FormLabel className="text-sm text-zinc-400">
                            <Clock className="inline h-3.5 w-3.5 mr-1.5 opacity-70" />
                            Regular Hours
                          </FormLabel>
                          <FieldStatus hasData={!!field.value?.periods?.length} />
                        </div>
                        <FormControl>
                          <HoursEditor
                            value={field.value}
                            onChange={field.onChange}
                            disabled={isPending || isSyncing}
                          />
                        </FormControl>
                        <FormDescription className="text-zinc-500">
                          Set your business operating hours
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </motion.div>

            {/* Media Health Card - Full width with extra top margin for separation */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="md:col-span-2 mt-2"
            >
              <Card className="border-white/[0.12] bg-zinc-900/60 backdrop-blur-sm shadow-lg shadow-black/20 hover:border-white/[0.18] transition-colors">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between mb-1">
                    <CardTitle className="flex items-center gap-2.5 text-lg font-semibold text-white">
                      <ImageIcon className="h-5 w-5 text-primary" />
                      Media Health
                    </CardTitle>
                    <SectionStatusBadge status={mediaStatus} />
                  </div>
                  <CardDescription className="flex items-center justify-between text-zinc-500 text-sm">
                    <span>{mediaStatus.reason}</span>
                    {mediaStatus.status !== 'complete' && location.metadata?.mapsUri && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        asChild
                        className="h-7 px-2 text-xs text-primary hover:text-primary hover:bg-primary/10"
                      >
                        <a href={location.metadata.mapsUri} target="_blank" rel="noopener noreferrer">
                          Upload on Google
                          <ExternalLink className="w-3 h-3 ml-1" />
                        </a>
                      </Button>
                    )}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-2">
                  <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                    {/* Logo Preview */}
                    <div className="space-y-3" id="media-logo">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-zinc-400">Logo</span>
                        <FieldStatus hasData={!!location.metadata?.logoUrl} />
                      </div>
                      <div className="relative aspect-square w-full max-w-[120px] rounded-xl border border-white/10 bg-zinc-800/50 overflow-hidden">
                        {location.metadata?.logoUrl ? (
                          <Image
                            src={location.metadata.logoUrl}
                            alt="Business Logo"
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex items-center justify-center h-full">
                            <ImageIcon className="h-8 w-8 text-zinc-600" />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Cover Preview */}
                    <div className="space-y-3" id="media-cover">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-zinc-400">Cover Photo</span>
                        <FieldStatus hasData={!!location.metadata?.coverUrl} />
                      </div>
                      <div className="relative aspect-video w-full rounded-xl border border-white/10 bg-zinc-800/50 overflow-hidden">
                        {location.metadata?.coverUrl ? (
                          <Image
                            src={location.metadata.coverUrl}
                            alt="Cover Photo"
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex items-center justify-center h-full">
                            <ImageIcon className="h-8 w-8 text-zinc-600" />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Status List */}
                    <div className="space-y-3">
                      <span className="text-sm text-zinc-400">Status</span>
                      {/* Inner container: Softer border than section card */}
                      <div className="space-y-3 rounded-lg border border-white/[0.08] bg-zinc-800/40 p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-zinc-400">Logo</span>
                          {location.metadata?.logoUrl ? (
                            <span className="flex items-center gap-1 text-emerald-500 text-sm">
                              <Check className="h-4 w-4" /> Uploaded
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-red-500 text-sm">
                              <X className="h-4 w-4" /> Missing
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-zinc-400">Cover Photo</span>
                          {location.metadata?.coverUrl ? (
                            <span className="flex items-center gap-1 text-emerald-500 text-sm">
                              <Check className="h-4 w-4" /> Uploaded
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-red-500 text-sm">
                              <X className="h-4 w-4" /> Missing
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-zinc-400">Additional Photos</span>
                          <span className="flex items-center gap-1 text-yellow-500 text-sm">
                            <AlertTriangle className="h-4 w-4" /> Add more
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-zinc-500">
                        Upload more photos in Google Business Profile to improve SEO
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </form>
      </Form>
    </div>
  );
}
