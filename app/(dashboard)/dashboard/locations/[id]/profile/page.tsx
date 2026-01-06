"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import {
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Camera,
  Facebook,
  Instagram,
  Linkedin,
  Twitter,
  Youtube,
  ExternalLink,
  Pin as PinIcon,
  Music2,
  MessageCircle,
  MapPin,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { cn, sanitizeUrl } from "@/lib/utils";
import { updateLocation } from "@/app/actions/locations";
import { useServerAction } from "@/hooks/use-server-action";
import { MediaUploader } from "@/components/locations/media-uploader";
import { PageSkeleton } from "@/components/locations/shared";
import {
  ContactEditSheet,
  DescriptionEditSheet,
  SocialEditSheet,
  ServiceAreaEditSheet,
  type ServiceAreaData,
} from "@/components/locations/business-info";
import { SyncPromptBanner } from "@/components/locations/sync-prompt-banner";
import type { SocialProfiles } from "@/components/locations/social-profiles-editor";
import { ContextProvider } from "@/components/agent/context-provider";
import type { LocationsContextData } from "@/lib/store/agent-store";
import {
  ProfileScoreHero,
  ProfileImprovements,
  ProfileAccordion,
  AccordionSectionHeader,
} from "@/components/locations/profile-audit";
import { calculateProfileScore, type ProfileImprovement } from "@/lib/profile/score-calculator";

// ============================================================================
// Types
// ============================================================================

interface ServiceAreaPlace {
  placeId?: string;
  placeName?: string;
}

interface ServiceAreaBusiness {
  businessType?: "CUSTOMER_LOCATION_ONLY" | "CUSTOMER_AND_BUSINESS_LOCATION";
  places?: { places?: ServiceAreaPlace[] };
  regionCode?: string;
}

interface LocationData {
  id: string;
  locationName: string;
  primaryCategory: string | null;
  primaryCategoryId: string | null;
  additionalCategories: Array<{ displayName: string; categoryId: string }> | null;
  address: {
    addressLines?: string[] | null;
    locality?: string | null;
    administrativeArea?: string | null;
    regionCode?: string | null;
    languageCode?: string | null;
  } | null;
  latitude?: string | null;
  longitude?: string | null;
  serviceArea: ServiceAreaBusiness | null;
  phone: string | null;
  websiteUrl: string | null;
  description: string | null;
  socialProfiles: SocialProfiles | null;
  metadata: {
    logoUrl?: string | null;
    coverUrl?: string | null;
    mapsUri?: string | null;
    placeId?: string | null;
  } | null;
}

// ============================================================================
// Social Platform Config
// ============================================================================

const socialPlatforms = [
  { key: "facebook", name: "Facebook", Icon: Facebook, color: "bg-[#1877F2]" },
  { key: "instagram", name: "Instagram", Icon: Instagram, color: "bg-gradient-to-br from-[#833AB4] via-[#FD1D1D] to-[#F77737]" },
  { key: "twitter", name: "X (Twitter)", Icon: Twitter, color: "bg-black border border-white/20" },
  { key: "youtube", name: "YouTube", Icon: Youtube, color: "bg-[#FF0000]" },
  { key: "linkedin", name: "LinkedIn", Icon: Linkedin, color: "bg-[#0A66C2]" },
  { key: "pinterest", name: "Pinterest", Icon: PinIcon, color: "bg-[#E60023]" },
  { key: "tiktok", name: "TikTok", Icon: Music2, color: "bg-black border border-white/20" },
  { key: "whatsapp", name: "WhatsApp", Icon: MessageCircle, color: "bg-[#25D366]" },
];

// ============================================================================
// Helper Functions
// ============================================================================

function formatAddress(address: LocationData["address"]): string {
  if (!address) return "";

  const parts: string[] = [];

  if (address.addressLines?.length) {
    parts.push(...address.addressLines);
  }

  if (address.locality) {
    parts.push(address.locality);
  }

  if (address.administrativeArea) {
    parts.push(address.administrativeArea);
  }

  return parts.join(", ");
}

function getServiceAreaDescription(serviceArea: ServiceAreaBusiness | null): string {
  if (!serviceArea) return "";

  if (serviceArea.businessType === "CUSTOMER_LOCATION_ONLY") {
    return "Service area business (visits customers)";
  }

  if (serviceArea.businessType === "CUSTOMER_AND_BUSINESS_LOCATION") {
    return "Serves customers at business location and at their location";
  }

  const places = serviceArea.places?.places;
  if (places?.length) {
    return places.map(p => p.placeName).filter(Boolean).join(", ");
  }

  return "";
}

// ============================================================================
// Main Component
// ============================================================================

export default function ProfilePage() {
  const params = useParams();
  const locationId = params.id as string;

  const [location, setLocation] = useState<LocationData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Sheet states
  const [contactSheetOpen, setContactSheetOpen] = useState(false);
  const [descriptionSheetOpen, setDescriptionSheetOpen] = useState(false);
  const [socialSheetOpen, setSocialSheetOpen] = useState(false);
  const [serviceAreaSheetOpen, setServiceAreaSheetOpen] = useState(false);
  const [isSavingServiceArea, setIsSavingServiceArea] = useState(false);

  // Sync prompt dialog state
  const [syncPromptOpen, setSyncPromptOpen] = useState(false);

  // Server action
  const { execute: executeUpdate, isPending: isUpdating } = useServerAction(
    updateLocation,
    { successMessage: "Changes saved!", showErrorToast: true }
  );

  // Fetch data
  useEffect(() => {
    async function fetchLocation() {
      try {
        const response = await fetch(`/api/locations/${locationId}`);
        if (!response.ok) throw new Error("Location not found");
        const data = await response.json();
        setLocation(data);
      } catch {
        toast.error("Failed to load location data");
      } finally {
        setIsLoading(false);
      }
    }
    fetchLocation();
  }, [locationId]);

  // Calculate profile score
  const profileScore = useMemo(() => {
    if (!location) return null;
    return calculateProfileScore(location);
  }, [location]);

  // Handle update - shows sync prompt after successful save
  const handleUpdate = useCallback(
    async (updates: Record<string, unknown>) => {
      const result = await executeUpdate({ locationId, data: updates });
      if (result?.success) {
        setLocation((prev) => (prev ? { ...prev, ...updates } as LocationData : null));
        setSyncPromptOpen(true);
      }
      return result?.success;
    },
    [executeUpdate, locationId]
  );

  // Handle improvement action
  const handleImprovementAction = useCallback((improvement: ProfileImprovement) => {
    switch (improvement.field) {
      case "description":
        setDescriptionSheetOpen(true);
        break;
      case "socialProfiles":
        setSocialSheetOpen(true);
        break;
      case "logo":
      case "cover":
        // Scroll to branding section or open media uploader
        break;
      case "primaryCategory":
      case "additionalCategories":
      case "phone":
      case "websiteUrl":
        setContactSheetOpen(true);
        break;
      case "serviceArea":
      case "address":
        setServiceAreaSheetOpen(true);
        break;
    }
  }, []);

  if (isLoading) return <PageSkeleton />;
  if (!location || !profileScore) return null;

  const initials = location.locationName.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const socialCount = Object.values(location.socialProfiles || {}).filter(Boolean).length;
  const formattedAddress = formatAddress(location.address);
  const serviceAreaDesc = getServiceAreaDescription(location.serviceArea);

  const safeWebsiteUrl = sanitizeUrl(location.websiteUrl);
  const safeMapsUri = sanitizeUrl(location.metadata?.mapsUri);

  // Prepare context data for AI sidebar
  const contextData: LocationsContextData = {
    locations: [
      {
        id: location.id,
        locationName: location.locationName,
        averageRating: null,
        totalReviewCount: null,
      },
    ],
    selectedLocationId: location.id,
  };

  // Get section by ID
  const getSection = (id: string) => profileScore.sections.find(s => s.id === id);

  return (
    <ContextProvider
      context={{
        pageType: "locations",
        data: contextData,
        suggestedActions: [
          "Optimize business description",
          "Check NAP consistency",
          "Suggest missing attributes",
        ],
      }}
    >
      {/* Edit Sheets */}
      <ContactEditSheet
        open={contactSheetOpen}
        onOpenChange={setContactSheetOpen}
        businessName={location.locationName}
        primaryCategory={
          location.primaryCategory && location.primaryCategoryId
            ? { displayName: location.primaryCategory, categoryId: location.primaryCategoryId }
            : null
        }
        additionalCategories={location.additionalCategories || null}
        phone={location.phone || ""}
        website={location.websiteUrl || ""}
        description={location.description || ""}
        locationId={locationId}
        regionCode={location.address?.regionCode || "AE"}
        onSave={async ({ phone, website, description, primaryCategory, additionalCategories }) => {
          await handleUpdate({
            phone: phone || null,
            websiteUrl: website || null,
            description: description || null,
            primaryCategory: primaryCategory?.displayName || null,
            primaryCategoryId: primaryCategory?.categoryId || null,
            additionalCategories: additionalCategories?.length ? additionalCategories : null,
          } as Partial<LocationData>);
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

      <ServiceAreaEditSheet
        open={serviceAreaSheetOpen}
        onOpenChange={setServiceAreaSheetOpen}
        serviceArea={location.serviceArea as ServiceAreaData | null}
        regionCode={location.address?.regionCode || "AE"}
        onSave={async (serviceArea) => {
          setIsSavingServiceArea(true);
          try {
            await handleUpdate({ serviceArea });
            setLocation((prev) => prev ? { ...prev, serviceArea } as LocationData : null);
            toast.success("Service area updated!");
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Failed to update");
            throw error;
          } finally {
            setIsSavingServiceArea(false);
          }
        }}
        isSaving={isSavingServiceArea}
      />

      {/* Sync Prompt Banner */}
      <SyncPromptBanner
        show={syncPromptOpen}
        onClose={() => setSyncPromptOpen(false)}
        locationId={locationId}
      />

      {/* Page Content */}
      <div className="p-6 max-w-5xl mx-auto">
        {/* ═══════════════════════════════════════════════════════
            HERO: Profile Audit Summary
        ═══════════════════════════════════════════════════════ */}
        <ProfileScoreHero score={profileScore} locationName={location.locationName} />

        {/* ═══════════════════════════════════════════════════════
            SUGGESTED IMPROVEMENTS
        ═══════════════════════════════════════════════════════ */}
        <ProfileImprovements
          improvements={profileScore.improvements}
          onAction={handleImprovementAction}
        />

        {/* ═══════════════════════════════════════════════════════
            ACCORDION SECTIONS
        ═══════════════════════════════════════════════════════ */}
        <ProfileAccordion sections={profileScore.sections}>
          {(sectionId, isOpen, toggle) => {
            const section = getSection(sectionId);
            if (!section) return null;

            return (
              <div key={sectionId}>
                {/* Basic Information */}
                {sectionId === "basic-info" && (
                  <>
                    <AccordionSectionHeader
                      section={section}
                      isOpen={isOpen}
                      onToggle={toggle}
                      subtitle={`Name, category, contact • ${location.primaryCategory ? "5/5" : "4/5"} fields`}
                    />
                    {isOpen && (
                      <div className="mt-3 bg-card/50 border border-white/10 rounded-xl p-4">
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-xs text-muted-foreground">Business details</span>
                          <button
                            onClick={() => setContactSheetOpen(true)}
                            className="text-xs text-primary hover:text-primary/80 font-medium"
                          >
                            Edit →
                          </button>
                        </div>
                        <div className="space-y-3">
                          <InfoItem
                            label="Business Name"
                            value={location.locationName}
                            complete
                          />
                          <InfoItem
                            label="Category"
                            value={location.primaryCategory || "Not set"}
                            complete={!!location.primaryCategory}
                          />
                          {location.additionalCategories && location.additionalCategories.length > 0 && (
                            <InfoItem
                              label="Additional Categories"
                              value={location.additionalCategories.map(c => c.displayName).join(", ")}
                              complete
                            />
                          )}
                          <InfoItem
                            label="Phone"
                            value={location.phone || "Not configured"}
                            complete={!!location.phone}
                          />
                          <InfoItem
                            label="Website"
                            value={
                              safeWebsiteUrl ? (
                                <a href={safeWebsiteUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                                  {safeWebsiteUrl.replace(/^https?:\/\//, "").split("/")[0]}
                                </a>
                              ) : (
                                "Not configured"
                              )
                            }
                            complete={!!safeWebsiteUrl}
                          />
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Location & Service Area */}
                {sectionId === "location" && (
                  <>
                    <AccordionSectionHeader
                      section={section}
                      isOpen={isOpen}
                      onToggle={toggle}
                      subtitle={formattedAddress || "Address and coverage"}
                    />
                    {isOpen && (
                      <div className="mt-3 bg-card/50 border border-white/10 rounded-xl p-4">
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-xs text-muted-foreground">Location details</span>
                          <button
                            onClick={() => setServiceAreaSheetOpen(true)}
                            className="text-xs text-primary hover:text-primary/80 font-medium"
                          >
                            Edit →
                          </button>
                        </div>

                        {/* Mini Map Placeholder */}
                        {safeMapsUri && (
                          <a
                            href={safeMapsUri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block relative h-32 rounded-xl overflow-hidden border border-white/10 bg-muted mb-4 group"
                          >
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="text-center">
                                <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center mx-auto mb-1 shadow-lg shadow-primary/30">
                                  <MapPin className="w-5 h-5 text-white" />
                                </div>
                                <p className="text-foreground text-xs font-medium">{location.address?.locality || "View Location"}</p>
                              </div>
                            </div>
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <span className="flex items-center gap-2 text-white text-xs font-medium">
                                <ExternalLink className="h-3 w-3" />
                                Open in Google Maps
                              </span>
                            </div>
                          </a>
                        )}

                        <div className="space-y-3">
                          <InfoItem
                            label="Address"
                            value={formattedAddress || "No address configured"}
                            complete={!!formattedAddress}
                          />
                          {location.address?.regionCode && (
                            <InfoItem
                              label="Region"
                              value={
                                <span className="flex items-center gap-2">
                                  <span className="text-lg">
                                    {location.address.regionCode === "AE" ? "🇦🇪" :
                                     location.address.regionCode === "SA" ? "🇸🇦" : "🌍"}
                                  </span>
                                  {location.address.regionCode}
                                </span>
                              }
                              complete
                            />
                          )}
                          {location.latitude && location.longitude && (
                            <InfoItem
                              label="Coordinates"
                              value={`${parseFloat(location.latitude).toFixed(6)}, ${parseFloat(location.longitude).toFixed(6)}`}
                              complete
                            />
                          )}
                          <InfoItem
                            label="Service Area"
                            value={serviceAreaDesc || "Not configured"}
                            complete={!!location.serviceArea}
                          />
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Business Description */}
                {sectionId === "description" && (
                  <>
                    <AccordionSectionHeader
                      section={section}
                      isOpen={isOpen}
                      onToggle={toggle}
                      subtitle={location.description ? `${location.description.length} characters` : "Not set"}
                    />
                    {isOpen && (
                      <div className="mt-3 bg-card/50 border border-white/10 rounded-xl p-4">
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-xs text-muted-foreground">Tell customers what makes you unique</span>
                          <button
                            onClick={() => setDescriptionSheetOpen(true)}
                            className="text-xs text-primary hover:text-primary/80 font-medium"
                          >
                            {location.description ? "Edit →" : "Add →"}
                          </button>
                        </div>

                        {location.description ? (
                          <>
                            <div className="bg-muted/50 rounded-xl p-4 text-right" dir="auto">
                              <p className="text-foreground/80 text-sm leading-relaxed whitespace-pre-wrap">
                                {location.description}
                              </p>
                            </div>

                            {/* AI Suggestion if description is short */}
                            {location.description.length < 400 && (
                              <div className="mt-3 p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl">
                                <div className="flex items-start gap-3">
                                  <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <Sparkles className="w-4 h-4 text-purple-400" />
                                  </div>
                                  <div className="flex-1">
                                    <p className="text-foreground text-xs font-medium mb-1">AI Suggestion</p>
                                    <p className="text-muted-foreground text-xs">
                                      Add keywords like &ldquo;VIP&rdquo;, &ldquo;best&rdquo;, &ldquo;service&rdquo; to improve your search ranking. Would you like me to rewrite it?
                                    </p>
                                  </div>
                                  <button
                                    onClick={() => setDescriptionSheetOpen(true)}
                                    className="px-3 py-1.5 bg-purple-500 hover:bg-purple-600 text-white text-xs font-medium rounded-lg flex items-center gap-1"
                                  >
                                    <Sparkles className="w-3.5 h-3.5" />
                                    Improve with AI
                                  </button>
                                </div>
                              </div>
                            )}

                            <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/5">
                              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                <span>📝 {location.description.length}/400 characters</span>
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="flex items-center gap-4 py-4">
                            <AlertCircle className="h-5 w-5 text-warning shrink-0" />
                            <div className="flex-1">
                              <p className="text-sm text-foreground font-medium">No description added</p>
                              <p className="text-xs text-muted-foreground">
                                Add a description to improve your local SEO and help customers find you
                              </p>
                            </div>
                            <button
                              onClick={() => setDescriptionSheetOpen(true)}
                              className="text-xs font-medium text-primary bg-primary/10 px-3 py-1.5 rounded-lg hover:bg-primary/20 transition-colors"
                            >
                              Add Description
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {/* Gallery & Branding */}
                {sectionId === "branding" && (
                  <>
                    <AccordionSectionHeader
                      section={section}
                      isOpen={isOpen}
                      onToggle={toggle}
                      subtitle="Logo and cover photo"
                      preview={
                        <div className="flex -space-x-2">
                          {location.metadata?.logoUrl && (
                            <Image
                              src={location.metadata.logoUrl}
                              alt="Logo"
                              width={24}
                              height={24}
                              className="w-6 h-6 rounded border-2 border-card object-cover"
                            />
                          )}
                          {location.metadata?.coverUrl && (
                            <Image
                              src={location.metadata.coverUrl}
                              alt="Cover"
                              width={24}
                              height={24}
                              className="w-6 h-6 rounded border-2 border-card object-cover"
                            />
                          )}
                        </div>
                      }
                    />
                    {isOpen && (
                      <div className="mt-3 bg-card/50 border border-white/10 rounded-xl p-4">
                        <div className="grid grid-cols-2 gap-4">
                          {/* Logo Card */}
                          <div className={cn(
                            "bg-muted/30 rounded-xl p-4 flex items-center gap-4 group hover:bg-muted/50 transition-colors",
                            !location.metadata?.logoUrl && "border border-dashed border-warning/30"
                          )}>
                            <div className="w-16 h-16 rounded-xl overflow-hidden border border-white/10 bg-muted flex items-center justify-center shrink-0">
                              {location.metadata?.logoUrl ? (
                                <Image
                                  src={location.metadata.logoUrl}
                                  alt="Logo"
                                  width={64}
                                  height={64}
                                  className="object-cover w-full h-full"
                                />
                              ) : (
                                <span className="text-xl font-bold text-primary">{initials}</span>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                {location.metadata?.logoUrl ? (
                                  <CheckCircle2 className="h-4 w-4 text-success" />
                                ) : (
                                  <AlertCircle className="h-4 w-4 text-warning" />
                                )}
                                <span className="text-sm font-medium text-foreground">
                                  {location.metadata?.logoUrl ? "Logo Uploaded" : "Logo Missing"}
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground">Square image, min 250×250px</p>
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
                                <button className="p-2 rounded-lg bg-white/5 text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors">
                                  <Camera className="h-4 w-4" />
                                </button>
                              }
                            />
                          </div>

                          {/* Cover Card */}
                          <div className={cn(
                            "bg-muted/30 rounded-xl p-4 flex items-center gap-4 group hover:bg-muted/50 transition-colors",
                            !location.metadata?.coverUrl && "border border-dashed border-warning/30"
                          )}>
                            <div className="w-24 h-16 rounded-lg overflow-hidden border border-white/10 bg-muted flex items-center justify-center shrink-0">
                              {location.metadata?.coverUrl ? (
                                <Image
                                  src={location.metadata.coverUrl}
                                  alt="Cover"
                                  width={96}
                                  height={64}
                                  className="object-cover w-full h-full"
                                />
                              ) : (
                                <ImageIcon className="h-6 w-6 text-muted-foreground" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                {location.metadata?.coverUrl ? (
                                  <CheckCircle2 className="h-4 w-4 text-success" />
                                ) : (
                                  <AlertCircle className="h-4 w-4 text-warning" />
                                )}
                                <span className="text-sm font-medium text-foreground">
                                  {location.metadata?.coverUrl ? "Cover Photo Set" : "Cover Missing"}
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground">16:9 ratio, min 1080×608px</p>
                            </div>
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
                                <button className="p-2 rounded-lg bg-white/5 text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors">
                                  <Camera className="h-4 w-4" />
                                </button>
                              }
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Social Profiles */}
                {sectionId === "social" && (
                  <>
                    <AccordionSectionHeader
                      section={section}
                      isOpen={isOpen}
                      onToggle={toggle}
                      subtitle={`${socialCount} connected • ${8 - socialCount} missing`}
                      preview={
                        <div className="flex -space-x-1">
                          {socialPlatforms.slice(0, 4).map(({ key, Icon, color }) => {
                            const hasProfile = !!(location.socialProfiles as Record<string, string | null> | null)?.[key];
                            if (!hasProfile) return null;
                            return (
                              <div key={key} className={cn("w-5 h-5 rounded flex items-center justify-center", color)}>
                                <Icon className="w-3 h-3 text-white" />
                              </div>
                            );
                          })}
                          {socialCount > 4 && (
                            <div className="w-5 h-5 bg-muted rounded flex items-center justify-center text-muted-foreground text-[10px] font-medium">
                              +{socialCount - 4}
                            </div>
                          )}
                        </div>
                      }
                    />
                    {isOpen && (
                      <div className="mt-3 bg-card/50 border border-white/10 rounded-xl p-4">
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-xs text-muted-foreground">Connect your social accounts</span>
                          <button
                            onClick={() => setSocialSheetOpen(true)}
                            className="text-xs text-primary hover:text-primary/80 font-medium"
                          >
                            Manage →
                          </button>
                        </div>

                        <div className="grid grid-cols-4 gap-2">
                          {socialPlatforms.map(({ key, name, Icon, color }) => {
                            const url = (location.socialProfiles as Record<string, string | null> | null)?.[key];
                            const safeUrl = sanitizeUrl(url);
                            const hasProfile = !!safeUrl;

                            return (
                              <div
                                key={key}
                                className={cn(
                                  "p-2 rounded-lg flex items-center gap-2 transition-colors",
                                  hasProfile
                                    ? "bg-muted/30"
                                    : "bg-muted/10 border border-dashed border-muted-foreground/20"
                                )}
                              >
                                <div className={cn(
                                  "w-7 h-7 rounded flex items-center justify-center flex-shrink-0",
                                  color,
                                  !hasProfile && "opacity-40"
                                )}>
                                  <Icon className="w-4 h-4 text-white" />
                                </div>
                                <div className="min-w-0">
                                  <p className={cn(
                                    "text-[10px] font-medium truncate",
                                    hasProfile ? "text-foreground" : "text-muted-foreground"
                                  )}>
                                    {name}
                                  </p>
                                  <p className={cn(
                                    "text-[9px]",
                                    hasProfile ? "text-success" : "text-muted-foreground"
                                  )}>
                                    {hasProfile ? "Connected" : "Not set"}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          }}
        </ProfileAccordion>
      </div>
    </ContextProvider>
  );
}

// ============================================================================
// Info Item Component
// ============================================================================

function InfoItem({
  label,
  value,
  complete,
}: {
  label: string;
  value: React.ReactNode;
  complete: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2">
        <span className={cn("text-sm", complete ? "text-foreground" : "text-muted-foreground")}>
          {value}
        </span>
        {complete ? (
          <CheckCircle2 className="w-4 h-4 text-success" />
        ) : (
          <AlertCircle className="w-4 h-4 text-warning" />
        )}
      </div>
    </div>
  );
}
