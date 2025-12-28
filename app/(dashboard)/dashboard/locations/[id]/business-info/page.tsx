"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Phone,
  Globe,
  Clock,
  FileText,
  Loader2,
  ExternalLink,
  AlertCircle,
  Camera,
  Share2,
  Settings2,
  RefreshCw,
  CheckCircle2,
  Image as ImageIcon,
  Sparkles,
  ArrowRight,
  AlertOctagon,
  ClipboardList,
  Link as LinkIcon,
  Globe2,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import Image from "next/image";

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
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { updateLocation, syncLocationToGoogle } from "@/app/actions/locations";
import { useServerAction } from "@/hooks/use-server-action";
import { 
  calculateProfileStrength, 
  getTopRecommendation,
} from "@/lib/seo/profile-score";
import { MediaUploader } from "@/components/locations/media-uploader";
import { AttributesEditor } from "@/components/locations/attributes-editor";
import type { SocialProfiles } from "@/components/locations/social-profiles-editor";

// Edit Sheets
import {
  ContactEditSheet,
  DescriptionEditSheet,
  HoursEditSheet,
  SocialEditSheet,
} from "@/components/locations/business-info";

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

// Loading skeleton
function BusinessInfoSkeleton() {
  return (
    <div className="min-h-screen bg-[#050505]">
      <div className="max-w-4xl mx-auto px-6 py-10 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="md:col-span-2 h-[200px] rounded-xl bg-zinc-900" />
          <Skeleton className="h-[200px] rounded-xl bg-zinc-900" />
        </div>
        <Skeleton className="h-[160px] rounded-xl bg-zinc-900" />
        <Skeleton className="h-[300px] rounded-xl bg-zinc-900" />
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
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showUnsavedWarning, setShowUnsavedWarning] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>("Never");
  
  // Edit sheet states
  const [contactSheetOpen, setContactSheetOpen] = useState(false);
  const [hoursSheetOpen, setHoursSheetOpen] = useState(false);
  const [descriptionSheetOpen, setDescriptionSheetOpen] = useState(false);
  const [socialSheetOpen, setSocialSheetOpen] = useState(false);

  // Server actions
  const { execute: executeUpdate, isPending: isUpdating } = useServerAction(
    updateLocation,
    {
      successMessage: "Changes saved!",
      showErrorToast: true,
    }
  );

  const { execute: executeSync, isPending: isSyncing } = useServerAction(
    syncLocationToGoogle,
    {
      successMessage: "Synced to Google! Changes may take a few minutes to appear.",
      showErrorToast: true,
    }
  );

  // Fetch location data
  useEffect(() => {
    async function fetchLocation() {
      try {
        const response = await fetch(`/api/locations/${locationId}`);
        if (!response.ok) throw new Error("Location not found");
        const data = await response.json();
        setLocation(data);
        setLastSyncTime("15m ago"); // TODO: get from actual sync time
      } catch (error) {
        toast.error("Failed to load location data");
        router.push("/dashboard/locations");
      } finally {
        setIsLoading(false);
      }
    }
    fetchLocation();
  }, [locationId, router]);

  // Handle updates
  const handleUpdate = useCallback(async (updates: Partial<{
    phone: string | null;
    websiteUrl: string | null;
    regularHours: LocationData["regularHours"];
    description: string | null;
    socialProfiles: SocialProfiles | null;
    primaryCategory: { displayName: string; categoryId: string } | null;
    additionalCategories: Array<{ displayName: string; categoryId: string }> | null;
  }>) => {
    const result = await executeUpdate({
      locationId,
      data: updates,
    });

    if (result?.success) {
      // Update local state - extract and map category fields correctly
      setLocation(prev => {
        if (!prev) return null;
        const newState = { ...prev };
        
        if (updates.phone !== undefined) newState.phone = updates.phone;
        if (updates.websiteUrl !== undefined) newState.websiteUrl = updates.websiteUrl;
        if (updates.description !== undefined) newState.description = updates.description;
        if (updates.regularHours !== undefined) newState.regularHours = updates.regularHours;
        if (updates.socialProfiles !== undefined) newState.socialProfiles = updates.socialProfiles;
        
        // Handle category updates - map object format to LocationData format
        if (updates.primaryCategory !== undefined) {
          newState.primaryCategory = updates.primaryCategory?.displayName || null;
          newState.primaryCategoryId = updates.primaryCategory?.categoryId || null;
        }
        if (updates.additionalCategories !== undefined) {
          newState.additionalCategories = updates.additionalCategories;
        }
        
        return newState;
      });
      setHasUnsavedChanges(true);
    }
    return result?.success;
  }, [executeUpdate, locationId]);

  // Handle sync to Google
  const handleSyncToGoogle = async () => {
    await executeSync({ locationId });
    setHasUnsavedChanges(false);
    setLastSyncTime("Just now");
  };

  // Calculate profile strength
  const profileStrength = location ? calculateProfileStrength(location) : null;
  const topRecommendation = profileStrength ? getTopRecommendation(profileStrength.missingFields) : null;

  // Get missing items for action required grid
  const getMissingItems = () => {
    if (!profileStrength) return [];
    
    const items: Array<{
      id: string;
      icon: React.ReactNode;
      title: string;
      subtitle: string;
      points: number;
      action: string;
      onClick: () => void;
    }> = [];

    if (profileStrength.missingFields.includes("Description") || profileStrength.missingFields.includes("Description (too short)")) {
      items.push({
        id: "description",
        icon: <FileText className="h-[18px] w-[18px]" strokeWidth={1.5} />,
        title: "Description",
        subtitle: "Missing content",
        points: 8,
        action: "Add Now",
        onClick: () => setDescriptionSheetOpen(true),
      });
    }

    if (profileStrength.missingFields.includes("Cover Photo")) {
      items.push({
        id: "cover",
        icon: <ImageIcon className="h-[18px] w-[18px]" strokeWidth={1.5} />,
        title: "Cover Photo",
        subtitle: "Default placeholder",
        points: 15,
        action: "Upload",
        onClick: () => document.getElementById("cover-upload-trigger")?.click(),
      });
    }

    const socialCount = Object.values(location?.socialProfiles || {}).filter(Boolean).length;
    if (socialCount === 0) {
      items.push({
        id: "social",
        icon: <Share2 className="h-[18px] w-[18px]" strokeWidth={1.5} />,
        title: "Social Links",
        subtitle: "0 connected",
        points: 5,
        action: "Connect",
        onClick: () => setSocialSheetOpen(true),
      });
    }

    if (profileStrength.missingFields.includes("Business Hours")) {
      items.push({
        id: "hours",
        icon: <Clock className="h-[18px] w-[18px]" strokeWidth={1.5} />,
        title: "Hours",
        subtitle: "Not configured",
        points: 10,
        action: "Set Up",
        onClick: () => setHoursSheetOpen(true),
      });
    }

    if (profileStrength.missingFields.includes("Phone Number")) {
      items.push({
        id: "phone",
        icon: <Phone className="h-[18px] w-[18px]" strokeWidth={1.5} />,
        title: "Phone",
        subtitle: "Not added",
        points: 10,
        action: "Add",
        onClick: () => setContactSheetOpen(true),
      });
    }

    if (profileStrength.missingFields.includes("Website URL")) {
      items.push({
        id: "website",
        icon: <Globe className="h-[18px] w-[18px]" strokeWidth={1.5} />,
        title: "Website",
        subtitle: "Not added",
        points: 8,
        action: "Add",
        onClick: () => setContactSheetOpen(true),
      });
    }

    if (profileStrength.missingFields.includes("Logo")) {
      items.push({
        id: "logo",
        icon: <Camera className="h-[18px] w-[18px]" strokeWidth={1.5} />,
        title: "Logo",
        subtitle: "Not uploaded",
        points: 15,
        action: "Upload",
        onClick: () => document.getElementById("logo-upload-trigger")?.click(),
      });
    }

    return items.slice(0, 4); // Show max 4
  };

  // Format grouped hours
  const getGroupedHours = () => {
    if (!location?.regularHours?.periods?.length) return null;
    
    const dayOrder = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
    const grouped: Array<{ days: string; hours: string }> = [];
    
    let currentGroup: { days: string[]; open: string; close: string } | null = null;
    
    for (const day of dayOrder) {
      const period = location.regularHours.periods.find(p => p.openDay === day);
      const hours = period 
        ? `${formatTime(period.openTime)} - ${formatTime(period.closeTime)}`
        : "Closed";
      
      if (currentGroup && currentGroup.open === (period ? formatTime(period.openTime) : "") && currentGroup.close === (period ? formatTime(period.closeTime) : "")) {
        currentGroup.days.push(day);
      } else {
        if (currentGroup) {
          const dayStr = currentGroup.days.length === 1 
            ? currentGroup.days[0].slice(0, 3)
            : `${currentGroup.days[0].slice(0, 3)}-${currentGroup.days[currentGroup.days.length - 1].slice(0, 3)}`;
          grouped.push({ 
            days: dayStr, 
            hours: currentGroup.open ? `${currentGroup.open} - ${currentGroup.close}` : "Closed" 
          });
        }
        currentGroup = {
          days: [day],
          open: period ? formatTime(period.openTime) : "",
          close: period ? formatTime(period.closeTime) : "",
        };
      }
    }
    
    if (currentGroup) {
      const dayStr = currentGroup.days.length === 1 
        ? currentGroup.days[0].slice(0, 3)
        : `${currentGroup.days[0].slice(0, 3)}-${currentGroup.days[currentGroup.days.length - 1].slice(0, 3)}`;
      grouped.push({ 
        days: dayStr, 
        hours: currentGroup.open ? `${currentGroup.open} - ${currentGroup.close}` : "Closed" 
      });
    }
    
    return grouped;
  };

  if (isLoading) return <BusinessInfoSkeleton />;
  if (!location) return null;

  const initials = location.locationName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const missingItems = getMissingItems();
  const groupedHours = getGroupedHours();
  const socialCount = Object.values(location.socialProfiles || {}).filter(Boolean).length;

  return (
    <>
      {/* Edit Sheets */}
      <ContactEditSheet
        open={contactSheetOpen}
        onOpenChange={setContactSheetOpen}
        businessName={location.locationName}
        primaryCategory={location.primaryCategory && location.primaryCategoryId ? {
          displayName: location.primaryCategory,
          categoryId: location.primaryCategoryId,
        } : null}
        additionalCategories={location.additionalCategories || null}
        phone={location.phone || ""}
        website={location.websiteUrl || ""}
        description={location.description || ""}
        locationId={locationId}
        regionCode={location.address?.regionCode || "AE"}
        onSave={async ({ phone, website, description, primaryCategory, additionalCategories }) => {
          const updates: Partial<{
            phone: string | null;
            websiteUrl: string | null;
            description: string | null;
            primaryCategory: { displayName: string; categoryId: string } | null;
            additionalCategories: Array<{ displayName: string; categoryId: string }> | null;
          }> = { 
            phone: phone || null, 
            websiteUrl: website || null,
            description: description || null,
          };
          
          // Add category updates if they were changed
          if (primaryCategory !== undefined) {
            updates.primaryCategory = primaryCategory || null;
          }
          if (additionalCategories !== undefined) {
            updates.additionalCategories = additionalCategories && additionalCategories.length > 0 ? additionalCategories : null;
          }
          
          await handleUpdate(updates);
        }}
        isSaving={isUpdating}
      />

      <HoursEditSheet
        open={hoursSheetOpen}
        onOpenChange={setHoursSheetOpen}
        hours={location.regularHours}
        onSave={async (hours) => {
          await handleUpdate({ regularHours: hours });
        }}
        isSaving={isUpdating}
      />

      <DescriptionEditSheet
        open={descriptionSheetOpen}
        onOpenChange={setDescriptionSheetOpen}
        description={location.description || ""}
        locationId={locationId}
        onSave={async (description) => {
          await handleUpdate({ description: description || null });
        }}
        isSaving={isUpdating}
      />

      <SocialEditSheet
        open={socialSheetOpen}
        onOpenChange={setSocialSheetOpen}
        socialProfiles={location.socialProfiles}
        locationId={locationId}
        onSave={async (profiles) => {
          await handleUpdate({ socialProfiles: profiles });
        }}
        isSaving={isUpdating}
      />

      {/* Unsaved Changes Dialog */}
      <AlertDialog open={showUnsavedWarning} onOpenChange={setShowUnsavedWarning}>
        <AlertDialogContent className="border-white/10 bg-zinc-900">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-white">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              Unsaved Changes
            </AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              You have changes that haven&apos;t been synced to Google.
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
                handleSyncToGoogle();
                setShowUnsavedWarning(false);
              }}
              className="bg-orange-500 text-black hover:bg-orange-400"
            >
              Sync & Leave
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="min-h-screen bg-[#050505] text-gray-400 flex flex-col">
        {/* ═══════════════════════════════════════════════════════
            HEADER
        ═══════════════════════════════════════════════════════ */}
        <header className="sticky top-0 z-50 bg-[#050505]/80 backdrop-blur-xl border-b border-white/10">
          <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
            {/* Left: Back */}
            <button 
              onClick={() => hasUnsavedChanges ? setShowUnsavedWarning(true) : router.back()}
              className="flex items-center gap-2 text-gray-500 hover:text-white transition-colors group"
            >
              <ArrowLeft className="h-[18px] w-[18px] text-gray-600 group-hover:text-orange-500 transition-colors" strokeWidth={1.5} />
              <span className="text-sm font-medium">Locations</span>
            </button>

            {/* Center: Business Name */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center hidden sm:block">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                <h1 className="text-sm font-medium text-gray-200 tracking-tight">{location.locationName}</h1>
              </div>
            </div>
          </div>
        </header>

        {/* ═══════════════════════════════════════════════════════
            MAIN CONTENT
        ═══════════════════════════════════════════════════════ */}
        <main className="flex-1 w-full max-w-4xl mx-auto px-6 py-10 space-y-10">
          
          {/* Mobile Title */}
          <div className="sm:hidden flex flex-col items-center pb-2">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-gray-800 to-black border border-white/10 flex items-center justify-center text-white font-medium tracking-tighter text-lg mb-4 shadow-lg shadow-orange-500/10 overflow-hidden">
              {location.metadata?.logoUrl ? (
                <Image src={location.metadata.logoUrl} alt={location.locationName} width={48} height={48} className="object-cover" />
              ) : (
                initials
              )}
            </div>
            <h2 className="text-lg font-medium text-white tracking-tight">{location.locationName}</h2>
            <p className="text-xs text-gray-500 mt-1">{location.primaryCategory || "Business"}</p>
          </div>

          {/* ─────────────────────────────────────────────────────
              DASHBOARD STATS / SCORE
          ───────────────────────────────────────────────────── */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Score Card */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="md:col-span-2 rounded-xl p-6 relative overflow-hidden group"
              style={{
                background: "rgba(20, 20, 20, 0.6)",
                backdropFilter: "blur(12px)",
                border: "1px solid rgba(255, 255, 255, 0.08)",
                boxShadow: "0 0 20px -5px rgba(249, 115, 22, 0.15)",
              }}
            >
              {/* Decorative background */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-full blur-3xl pointer-events-none group-hover:bg-orange-500/10 transition-colors" />

              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-sm font-medium text-gray-200">Profile Health</h3>
                  <p className="text-xs text-gray-500 mt-1">Optimization score based on local SEO factors.</p>
                </div>
                <span className={cn(
                  "text-xs font-semibold px-2.5 py-1 rounded-full border shadow-[0_0_10px_rgba(249,115,22,0.1)]",
                  profileStrength && profileStrength.score >= 80 
                    ? "text-emerald-400 bg-emerald-950/30 border-emerald-500/20"
                    : profileStrength && profileStrength.score >= 60
                    ? "text-orange-400 bg-orange-950/30 border-orange-500/20"
                    : "text-red-400 bg-red-950/30 border-red-500/20"
                )}>
                  {profileStrength && profileStrength.score >= 80 ? "Excellent" : profileStrength && profileStrength.score >= 60 ? "Good Standing" : "Needs Work"}
                </span>
              </div>
              
              <div className="flex items-center gap-5 mb-6">
                <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${profileStrength?.score || 0}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 rounded-full shadow-[0_0_10px_rgba(249,115,22,0.4)]"
                  />
                </div>
                <span className="text-2xl font-semibold text-white tracking-tight">
                  {profileStrength?.score || 0}<span className="text-sm text-gray-500 font-normal">%</span>
                </span>
              </div>

              {/* AI Recommendation */}
              {topRecommendation && (
                <div className="flex items-start gap-4 bg-white/[0.03] border border-white/5 rounded-lg p-4 hover:border-orange-500/20 transition-colors">
                  <div className="mt-0.5 p-2 rounded-lg bg-orange-500/10 text-orange-500">
                    <Sparkles className="h-4 w-4" strokeWidth={1.5} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-200 font-medium">AI Recommendation</p>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                      {topRecommendation.field === "Description" || topRecommendation.field === "Description (too short)" 
                        ? <>Add a business description to increase your score by <span className="text-orange-400">+10 points</span>. We can generate this for you.</>
                        : <>{topRecommendation.message} <span className="text-orange-400">{topRecommendation.impact}</span></>
                      }
                    </p>
                  </div>
                  <button 
                    onClick={() => {
                      const mapping: Record<string, () => void> = {
                        description: () => setDescriptionSheetOpen(true),
                        phone: () => setContactSheetOpen(true),
                        websiteUrl: () => setContactSheetOpen(true),
                        regularHours: () => setHoursSheetOpen(true),
                        socialProfiles: () => setSocialSheetOpen(true),
                      };
                      mapping[topRecommendation.targetId]?.();
                    }}
                    className="text-xs font-medium text-black bg-zinc-100 hover:bg-white px-4 py-2 rounded-md transition-colors"
                  >
                    {topRecommendation.targetId === "description" ? "Auto-Generate" : "Fix Now"}
                  </button>
                </div>
              )}
            </motion.div>

            {/* Quick Stats */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-xl p-6 flex flex-col justify-between"
              style={{
                background: "rgba(20, 20, 20, 0.6)",
                backdropFilter: "blur(12px)",
                border: "1px solid rgba(255, 255, 255, 0.08)",
              }}
            >
              <div>
                <h3 className="text-sm font-medium text-gray-200 mb-4">Quick Actions</h3>
                <div className="space-y-3">
                  {location.metadata?.mapsUri && (
                    <a 
                      href={location.metadata.mapsUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full flex items-center justify-between text-xs font-medium text-gray-400 hover:text-white group p-2 hover:bg-white/5 rounded-lg transition-all"
                    >
                      <span className="flex items-center gap-2">
                        <Eye className="h-3.5 w-3.5 text-gray-600 group-hover:text-orange-500 transition-colors" />
                        View Public Profile
                      </span>
                      <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </a>
                  )}
                  <button className="w-full flex items-center justify-between text-xs font-medium text-gray-400 hover:text-white group p-2 hover:bg-white/5 rounded-lg transition-all">
                    <span className="flex items-center gap-2">
                      <Share2 className="h-3.5 w-3.5 text-gray-600 group-hover:text-orange-500 transition-colors" />
                      Share Profile Link
                    </span>
                    <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                </div>
              </div>
              <div className="pt-4 border-t border-white/5 mt-2">
                <p className="text-[10px] text-gray-600 uppercase tracking-wider font-semibold mb-2">Sync Status</p>
                <div className="flex items-center gap-2 text-xs text-emerald-500">
                  <CheckCircle2 className="h-3 w-3" />
                  Last synced {lastSyncTime}
                </div>
              </div>
            </motion.div>
          </section>

          {/* ─────────────────────────────────────────────────────
              ACTION REQUIRED GRID
          ───────────────────────────────────────────────────── */}
          {missingItems.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-4 px-1">
                <AlertOctagon className="h-4 w-4 text-orange-500" strokeWidth={1.5} />
                <h3 className="text-sm font-medium text-gray-200">Action Required ({missingItems.length})</h3>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {missingItems.map((item, index) => (
                  <motion.button
                    key={item.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={item.onClick}
                    className="group bg-[#0A0A0A] border border-white/10 rounded-xl p-4 hover:border-orange-500/40 hover:shadow-[0_0_15px_rgba(249,115,22,0.1)] transition-all duration-300 flex flex-col justify-between h-36 text-left relative overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent to-orange-900/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="flex justify-between items-start relative z-10">
                      <div className="p-2 bg-white/5 rounded-lg inline-flex text-gray-400 group-hover:text-orange-400 group-hover:bg-orange-500/10 transition-colors">
                        {item.icon}
                      </div>
                      <span className="text-[10px] font-mono text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">+{item.points}</span>
                    </div>
                    <div className="relative z-10">
                      <p className="text-xs font-medium text-gray-200 mt-2">{item.title}</p>
                      <p className="text-[11px] text-gray-600">{item.subtitle}</p>
                    </div>
                    <div className="relative z-10 flex items-center gap-1 text-[11px] font-medium text-orange-500 opacity-0 transform translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all">
                      {item.action} <ArrowRight className="h-2.5 w-2.5" />
                    </div>
                  </motion.button>
                ))}
              </div>
            </section>
          )}

          <hr className="border-white/5" />

          {/* ─────────────────────────────────────────────────────
              BASIC INFO
          ───────────────────────────────────────────────────── */}
          <section className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-[18px] w-[18px] text-gray-500" strokeWidth={1.5} />
                <h3 className="text-sm font-medium text-gray-200">Basic Info</h3>
              </div>
              <button 
                onClick={() => setContactSheetOpen(true)}
                className="text-xs font-medium text-gray-500 hover:text-orange-500 transition-colors flex items-center gap-1 group"
              >
                Edit Details
                <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" strokeWidth={1.5} />
              </button>
            </div>

            <div className="bg-[#0A0A0A] border border-white/10 rounded-xl divide-y divide-white/5 overflow-hidden">
              {/* Business Name */}
              <div className="flex items-start gap-4 p-4 hover:bg-white/[0.02] transition-colors">
                <CheckCircle2 className="h-4 w-4 text-orange-500 mt-0.5 shrink-0" strokeWidth={1.5} />
                <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2 w-full">
                  <span className="text-xs font-medium text-gray-500 w-32 shrink-0">Business Name</span>
                  <span className="text-sm text-gray-300">{location.locationName}</span>
                </div>
              </div>
              
              {/* Category */}
              {location.primaryCategory && (
                <div className="flex items-start gap-4 p-4 hover:bg-white/[0.02] transition-colors">
                  <CheckCircle2 className="h-4 w-4 text-orange-500 mt-0.5 shrink-0" strokeWidth={1.5} />
                  <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2 w-full">
                    <span className="text-xs font-medium text-gray-500 w-32 shrink-0">Category</span>
                    <span className="text-sm text-gray-300">{location.primaryCategory}</span>
                  </div>
                </div>
              )}
              
              {/* Phone */}
              <div className={cn(
                "flex items-start gap-4 p-4 transition-colors",
                location.phone ? "hover:bg-white/[0.02]" : "bg-orange-950/10 hover:bg-orange-950/20"
              )}>
                {location.phone ? (
                  <CheckCircle2 className="h-4 w-4 text-orange-500 mt-0.5 shrink-0" strokeWidth={1.5} />
                ) : (
                  <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" strokeWidth={1.5} />
                )}
                <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2 w-full">
                  <span className="text-xs font-medium text-gray-500 w-32 shrink-0">Phone</span>
                  {location.phone ? (
                    <span className="text-sm text-gray-300 font-mono tracking-tight">{location.phone}</span>
                  ) : (
                    <span className="text-sm text-gray-500 italic">Not configured</span>
                  )}
                </div>
                {!location.phone && (
                  <button 
                    onClick={() => setContactSheetOpen(true)}
                    className="text-xs font-medium text-orange-500 hover:text-orange-400 whitespace-nowrap bg-orange-500/10 px-2 py-1 rounded border border-orange-500/20"
                  >
                    Add Phone
                  </button>
                )}
              </div>
              
              {/* Website */}
              <div className={cn(
                "flex items-start gap-4 p-4 transition-colors",
                location.websiteUrl ? "hover:bg-white/[0.02]" : "bg-orange-950/10 hover:bg-orange-950/20"
              )}>
                {location.websiteUrl ? (
                  <CheckCircle2 className="h-4 w-4 text-orange-500 mt-0.5 shrink-0" strokeWidth={1.5} />
                ) : (
                  <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" strokeWidth={1.5} />
                )}
                <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2 w-full">
                  <span className="text-xs font-medium text-gray-500 w-32 shrink-0">Website</span>
                  {location.websiteUrl ? (
                    <a href={location.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-orange-500 hover:text-orange-400 hover:underline truncate max-w-xs transition-colors">
                      {location.websiteUrl}
                    </a>
                  ) : (
                    <span className="text-sm text-gray-500 italic">Not configured</span>
                  )}
                </div>
                {!location.websiteUrl && (
                  <button 
                    onClick={() => setContactSheetOpen(true)}
                    className="text-xs font-medium text-orange-500 hover:text-orange-400 whitespace-nowrap bg-orange-500/10 px-2 py-1 rounded border border-orange-500/20"
                  >
                    Add Website
                  </button>
                )}
              </div>
              
              {/* Description */}
              <div className={cn(
                "flex items-start gap-4 p-4 transition-colors",
                location.description ? "hover:bg-white/[0.02]" : "bg-orange-950/10 hover:bg-orange-950/20"
              )}>
                {location.description ? (
                  <CheckCircle2 className="h-4 w-4 text-orange-500 mt-0.5 shrink-0" strokeWidth={1.5} />
                ) : (
                  <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" strokeWidth={1.5} />
                )}
                <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2 w-full">
                  <span className="text-xs font-medium text-gray-500 w-32 shrink-0">Description</span>
                  {location.description ? (
                    <span className="text-sm text-gray-300 line-clamp-2">{location.description}</span>
                  ) : (
                    <span className="text-sm text-gray-500 italic">Not configured</span>
                  )}
                </div>
                {!location.description && (
                  <button 
                    onClick={() => setDescriptionSheetOpen(true)}
                    className="text-xs font-medium text-orange-500 hover:text-orange-400 whitespace-nowrap bg-orange-500/10 px-2 py-1 rounded border border-orange-500/20"
                  >
                    Add Description
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* ─────────────────────────────────────────────────────
              BUSINESS HOURS
          ───────────────────────────────────────────────────── */}
          <section className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <Clock className="h-[18px] w-[18px] text-gray-500" strokeWidth={1.5} />
                <h3 className="text-sm font-medium text-gray-200">Business Hours</h3>
              </div>
              <button 
                onClick={() => setHoursSheetOpen(true)}
                className="text-xs font-medium text-gray-500 hover:text-orange-500 transition-colors flex items-center gap-1 group"
              >
                Manage
                <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" strokeWidth={1.5} />
              </button>
            </div>

            <div className="bg-[#0A0A0A] border border-white/10 rounded-xl divide-y divide-white/5 overflow-hidden">
              {groupedHours && groupedHours.length > 0 ? (
                groupedHours.map((group, index) => (
                  <div key={index} className="flex items-start gap-4 p-4 hover:bg-white/[0.02] transition-colors">
                    <CheckCircle2 className="h-4 w-4 text-orange-500 mt-0.5 shrink-0" strokeWidth={1.5} />
                    <div className="flex justify-between w-full">
                      <span className="text-sm text-gray-500 capitalize">{group.days}</span>
                      <span className="text-sm text-gray-200 font-medium">{group.hours}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex items-start gap-4 p-4 bg-orange-950/10">
                  <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" strokeWidth={1.5} />
                  <div className="flex-1 flex justify-between items-center">
                    <span className="text-sm text-gray-400">Business hours not configured</span>
                    <button 
                      onClick={() => setHoursSheetOpen(true)}
                      className="text-xs font-medium text-orange-500 bg-orange-500/10 px-2.5 py-1 rounded border border-orange-500/20 hover:bg-orange-500/20 transition-colors"
                    >
                      Set Hours
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* ─────────────────────────────────────────────────────
              MEDIA / GALLERY
          ───────────────────────────────────────────────────── */}
          <section className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <ImageIcon className="h-[18px] w-[18px] text-gray-500" strokeWidth={1.5} />
                <h3 className="text-sm font-medium text-gray-200">Gallery & Assets</h3>
              </div>
              <button className="text-xs font-medium text-gray-500 hover:text-orange-500 transition-colors flex items-center gap-1 group">
                Manage Gallery
                <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" strokeWidth={1.5} />
              </button>
            </div>

            <div className="bg-[#0A0A0A] border border-white/10 rounded-xl divide-y divide-white/5 overflow-hidden">
              {/* Logo */}
              <div className={cn(
                "flex items-center gap-4 p-4 transition-colors",
                location.metadata?.logoUrl ? "hover:bg-white/[0.02]" : "bg-orange-950/10 hover:bg-orange-950/20"
              )}>
                {location.metadata?.logoUrl ? (
                  <CheckCircle2 className="h-4 w-4 text-orange-500 shrink-0" strokeWidth={1.5} />
                ) : (
                  <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" strokeWidth={1.5} />
                )}
                <div className="flex items-center gap-3 flex-1">
                  {location.metadata?.logoUrl ? (
                    <div className="w-8 h-8 rounded-full overflow-hidden border border-white/20">
                      <Image src={location.metadata.logoUrl} alt="Logo" width={32} height={32} className="object-cover" />
                    </div>
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center text-[10px] tracking-tight font-bold border border-white/20">
                      {initials}
                    </div>
                  )}
                  <span className="text-sm text-gray-300">{location.metadata?.logoUrl ? "Logo Uploaded" : "Logo Not Set"}</span>
                </div>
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
                    <button id="logo-upload-trigger" className="text-xs text-gray-400 hover:text-white bg-white/5 px-2.5 py-1 rounded border border-white/10 hover:bg-white/10 transition-colors">
                      {location.metadata?.logoUrl ? "Change" : "Upload"}
                    </button>
                  }
                />
              </div>

              {/* Cover */}
              <div className={cn(
                "flex items-center gap-4 p-4 transition-colors",
                location.metadata?.coverUrl ? "hover:bg-white/[0.02]" : "bg-orange-950/10 hover:bg-orange-950/20"
              )}>
                {location.metadata?.coverUrl ? (
                  <CheckCircle2 className="h-4 w-4 text-orange-500 shrink-0" strokeWidth={1.5} />
                ) : (
                  <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" strokeWidth={1.5} />
                )}
                <div className="flex-1 flex justify-between items-center">
                  <span className="text-sm text-gray-300">{location.metadata?.coverUrl ? "Cover Photo Set" : "Cover Photo"}</span>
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
                      <button id="cover-upload-trigger" className={cn(
                        "text-xs px-2.5 py-1 rounded border transition-colors",
                        location.metadata?.coverUrl 
                          ? "text-gray-400 bg-white/5 border-white/10 hover:bg-white/10 hover:text-white"
                          : "text-amber-500 bg-amber-500/10 border-amber-500/20 hover:bg-amber-500/20"
                      )}>
                        {location.metadata?.coverUrl ? "Change" : "Upload Required"}
                      </button>
                    }
                  />
                </div>
              </div>
            </div>
          </section>

          {/* ─────────────────────────────────────────────────────
              SOCIAL PRESENCE
          ───────────────────────────────────────────────────── */}
          <section className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <LinkIcon className="h-[18px] w-[18px] text-gray-500" strokeWidth={1.5} />
                <h3 className="text-sm font-medium text-gray-200">Social Presence</h3>
              </div>
              {socialCount > 0 && (
                <button 
                  onClick={() => setSocialSheetOpen(true)}
                  className="text-xs font-medium text-gray-500 hover:text-orange-500 transition-colors flex items-center gap-1 group"
                >
                  Manage
                  <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" strokeWidth={1.5} />
                </button>
              )}
            </div>

            {socialCount > 0 ? (
              <div className="bg-[#0A0A0A] border border-white/10 rounded-xl divide-y divide-white/5 overflow-hidden">
                {Object.entries(location.socialProfiles || {}).filter(([_, value]) => value).map(([platform, url]) => (
                  <div key={platform} className="flex items-center gap-4 p-4 hover:bg-white/[0.02] transition-colors">
                    <CheckCircle2 className="h-4 w-4 text-orange-500 shrink-0" strokeWidth={1.5} />
                    <div className="flex-1 flex justify-between items-center">
                      <span className="text-sm text-gray-300 capitalize">{platform}</span>
                      <a href={url as string} target="_blank" rel="noopener noreferrer" className="text-xs text-orange-500 hover:text-orange-400 truncate max-w-[200px]">
                        {(url as string).replace(/^https?:\/\//, '').split('/')[0]}
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-[#0A0A0A] border border-white/10 rounded-xl p-8 flex flex-col items-center justify-center text-center space-y-4">
                <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center border border-white/10">
                  <Globe2 className="h-5 w-5 text-gray-400" strokeWidth={1.5} />
                </div>
                <div className="max-w-xs mx-auto">
                  <h4 className="text-sm font-medium text-gray-200">No social profiles linked</h4>
                  <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">Connecting social profiles increases visibility and trust score by approximately 15%.</p>
                </div>
                <button 
                  onClick={() => setSocialSheetOpen(true)}
                  className="text-xs font-medium bg-white text-black px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors shadow-lg shadow-white/5"
                >
                  Connect Social Profile
                </button>
              </div>
            )}
          </section>

          {/* ─────────────────────────────────────────────────────
              ATTRIBUTES
          ───────────────────────────────────────────────────── */}
          <section className="space-y-4 pb-12">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <Settings2 className="h-[18px] w-[18px] text-gray-500" strokeWidth={1.5} />
                <h3 className="text-sm font-medium text-gray-200">Attributes</h3>
              </div>
            </div>

            <div className="bg-[#0A0A0A] border border-white/10 rounded-xl p-5">
              <AttributesEditor
                locationId={locationId}
                categoryId={location.primaryCategoryId || null}
                regionCode={location.address?.regionCode || "AE"}
              />
            </div>
          </section>
        </main>

        {/* ═══════════════════════════════════════════════════════
            FOOTER
        ═══════════════════════════════════════════════════════ */}
        <footer className="border-t border-white/5 bg-[#050505] py-8 mt-auto">
          <div className="max-w-4xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-sm bg-orange-500" />
              <span className="text-xs text-gray-500 font-medium">NNH AI Studio</span>
            </div>
            <div className="text-xs text-gray-600">
              All systems operational.
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
