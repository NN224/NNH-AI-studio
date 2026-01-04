"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import {
  Building2,
  FileText,
  Image as ImageIcon,
  Share2,
  CheckCircle2,
  AlertCircle,
  Camera,
  Facebook,
  Instagram,
  Linkedin,
  Twitter,
  Youtube,
  ExternalLink,
  Pencil,
  Pin as PinIcon,
  Music2,
  MessageCircle,
  MapPin,
  Navigation,
  Map,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { updateLocation } from "@/app/actions/locations";
import { useServerAction } from "@/hooks/use-server-action";
import { MediaUploader } from "@/components/locations/media-uploader";
import {
  SectionHeader,
  Card,
  InfoRow,
  PageSkeleton,
} from "@/components/locations/shared";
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

function isValidUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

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

  // Handle update - shows sync prompt after successful save
  const handleUpdate = useCallback(
    async (updates: Record<string, unknown>) => {
      const result = await executeUpdate({ locationId, data: updates });
      if (result?.success) {
        setLocation((prev) => (prev ? { ...prev, ...updates } as LocationData : null));
        // Show sync prompt dialog after successful save
        setSyncPromptOpen(true);
      }
      return result?.success;
    },
    [executeUpdate, locationId]
  );

  if (isLoading) return <PageSkeleton />;
  if (!location) return null;

  const initials = location.locationName.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const socialCount = Object.values(location.socialProfiles || {}).filter(Boolean).length;
  const formattedAddress = formatAddress(location.address);
  const serviceAreaDesc = getServiceAreaDescription(location.serviceArea);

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

      {/* Sync Prompt Banner - Shows after saving changes */}
      <SyncPromptBanner
        show={syncPromptOpen}
        onClose={() => setSyncPromptOpen(false)}
        locationId={locationId}
      />

      {/* Page Content */}
      <div className="p-6 space-y-8 max-w-4xl mx-auto">
        {/* ═══════════════════════════════════════════════════════
            BASIC INFO SECTION
        ═══════════════════════════════════════════════════════ */}
        <section>
          <SectionHeader
            icon={Building2}
            title="Basic Information"
            description="Business name, category, and contact details"
            action={{ label: "Edit", onClick: () => setContactSheetOpen(true) }}
          />

          <Card>
            <div className="divide-y divide-white/5 -m-4">
              <InfoRow
                icon={CheckCircle2}
                label="Business Name"
                value={location.locationName}
                status="complete"
              />
              <InfoRow
                icon={location.primaryCategory ? CheckCircle2 : AlertCircle}
                label="Category"
                value={location.primaryCategory || "Not set"}
                status={location.primaryCategory ? "complete" : "missing"}
                action={!location.primaryCategory ? { label: "Add", onClick: () => setContactSheetOpen(true) } : undefined}
              />
              {location.additionalCategories && location.additionalCategories.length > 0 ? (
                <InfoRow
                  icon={CheckCircle2}
                  label="Additional Categories"
                  value={
                    <div className="flex flex-wrap gap-2">
                      {location.additionalCategories.map((cat, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 text-xs bg-white/5 border border-white/10 rounded-md text-zinc-300"
                        >
                          {cat.displayName}
                        </span>
                      ))}
                    </div>
                  }
                  status="complete"
                />
              ) : (
                <InfoRow
                  icon={AlertCircle}
                  label="Additional Categories"
                  value="Not configured"
                  status="missing"
                  action={{ label: "Add", onClick: () => setContactSheetOpen(true) }}
                />
              )}
              <InfoRow
                icon={location.phone ? CheckCircle2 : AlertCircle}
                label="Phone"
                value={location.phone || "Not configured"}
                status={location.phone ? "complete" : "missing"}
                action={!location.phone ? { label: "Add", onClick: () => setContactSheetOpen(true) } : undefined}
              />
              <InfoRow
                icon={location.websiteUrl ? CheckCircle2 : AlertCircle}
                label="Website"
                value={
                  location.websiteUrl ? (
                    <a
                      href={isValidUrl(location.websiteUrl) ? location.websiteUrl : '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                      onClick={(e) => {
                        if (!isValidUrl(location.websiteUrl)) {
                          e.preventDefault();
                          console.warn('Blocked potentially unsafe URL:', location.websiteUrl);
                        }
                      }}
                    >
                      {location.websiteUrl ? location.websiteUrl.replace(/^https?:\/\//, "").split("/")[0] : 'Invalid URL'}
                    </a>
                  ) : (
                    "Not configured"
                  )
                }
                status={location.websiteUrl ? "complete" : "missing"}
                action={!location.websiteUrl ? { label: "Add", onClick: () => setContactSheetOpen(true) } : undefined}
              />
            </div>
          </Card>
        </section>

        {/* ═══════════════════════════════════════════════════════
            LOCATION & SERVICE AREA SECTION
        ═══════════════════════════════════════════════════════ */}
        <section>
          <SectionHeader
            icon={MapPin}
            title="Location & Service Area"
            description="Your business address and service coverage"
            action={{ label: "Edit", onClick: () => setServiceAreaSheetOpen(true) }}
          />

          <Card>
            <div className="divide-y divide-white/5 -m-4">
              {/* Address */}
              <InfoRow
                icon={formattedAddress ? CheckCircle2 : AlertCircle}
                label="Address"
                value={formattedAddress || "No address configured"}
                status={formattedAddress ? "complete" : "missing"}
              />

              {/* Region */}
              {location.address?.regionCode && (
                <InfoRow
                  icon={CheckCircle2}
                  label="Region"
                  value={
                    <span className="flex items-center gap-2">
                      <span className="text-lg">
                        {location.address.regionCode === "AE" ? "🇦🇪" :
                         location.address.regionCode === "SA" ? "🇸🇦" :
                         location.address.regionCode === "US" ? "🇺🇸" :
                         location.address.regionCode === "GB" ? "🇬🇧" : "🌍"}
                      </span>
                      {location.address.regionCode}
                    </span>
                  }
                  status="complete"
                />
              )}

              {/* Coordinates */}
              {location.latitude && location.longitude ? (
                <InfoRow
                  icon={Navigation}
                  label="Coordinates"
                  value={`${parseFloat(location.latitude).toFixed(6)}, ${parseFloat(location.longitude).toFixed(6)}`}
                  status="complete"
                />
              ) : (
                <InfoRow
                  icon={Navigation}
                  label="Coordinates"
                  value="Not available"
                  status="missing"
                />
              )}

              {/* Google Maps Link */}
              {location.metadata?.mapsUri && (
                <InfoRow
                  icon={Map}
                  label="Google Maps"
                  value={
                    <a
                      href={isValidUrl(location.metadata?.mapsUri) ? location.metadata.mapsUri! : '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline flex items-center gap-1"
                      onClick={(e) => {
                        if (!isValidUrl(location.metadata?.mapsUri)) {
                          e.preventDefault();
                          console.warn('Blocked potentially unsafe URL:', location.metadata?.mapsUri);
                        }
                      }}
                    >
                      View on Google Maps
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  }
                  status="complete"
                />
              )}

              {/* Service Area */}
              {location.serviceArea ? (
                <InfoRow
                  icon={CheckCircle2}
                  label="Service Area"
                  value={
                    <div>
                      <p className="text-sm text-white">
                        {location.serviceArea.businessType === "CUSTOMER_LOCATION_ONLY"
                          ? "Service area business"
                          : "Hybrid business"}
                      </p>
                      {serviceAreaDesc && (
                        <p className="text-xs text-zinc-500 mt-1">{serviceAreaDesc}</p>
                      )}
                    </div>
                  }
                  status="complete"
                />
              ) : (
                <InfoRow
                  icon={AlertCircle}
                  label="Service Area"
                  value="Not configured"
                  status="missing"
                />
              )}
            </div>
          </Card>

          {/* Map Preview */}
          {location.metadata?.mapsUri && (
            <div className="mt-4">
              <a
                href={isValidUrl(location.metadata?.mapsUri) ? location.metadata.mapsUri! : '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="block relative h-48 rounded-xl overflow-hidden border border-white/10 bg-zinc-900 group"
                onClick={(e) => {
                  if (!isValidUrl(location.metadata?.mapsUri)) {
                    e.preventDefault();
                    console.warn('Blocked potentially unsafe URL:', location.metadata?.mapsUri);
                  }
                }}
              >
                {/* Placeholder with gradient */}
                <div className="absolute inset-0 bg-gradient-to-br from-zinc-800 to-zinc-900 flex items-center justify-center">
                  <div className="text-center">
                    <MapPin className="h-10 w-10 text-primary mx-auto mb-2" />
                    <p className="text-sm text-white font-medium">{location.locationName}</p>
                    <p className="text-xs text-zinc-500 mt-1">{formattedAddress}</p>
                  </div>
                </div>
                {/* Hover overlay */}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="flex items-center gap-2 text-white text-sm font-medium">
                    <ExternalLink className="h-4 w-4" />
                    Open in Google Maps
                  </span>
                </div>
              </a>
            </div>
          )}
        </section>

        {/* ═══════════════════════════════════════════════════════
            DESCRIPTION SECTION
        ═══════════════════════════════════════════════════════ */}
        <section>
          <SectionHeader
            icon={FileText}
            title="Business Description"
            description="Tell customers what makes your business unique"
            action={{ label: location.description ? "Edit" : "Add", onClick: () => setDescriptionSheetOpen(true) }}
          />

          <Card className={cn(!location.description && "border-amber-500/20 bg-amber-500/5")}>
            {location.description ? (
              <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">{location.description}</p>
            ) : (
              <div className="flex items-center gap-4 py-2">
                <AlertCircle className="h-5 w-5 text-amber-500 shrink-0" />
                <div className="flex-1">
                  <p className="text-sm text-white font-medium">No description added</p>
                  <p className="text-xs text-zinc-500">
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
          </Card>
        </section>

        {/* ═══════════════════════════════════════════════════════
            GALLERY SECTION
        ═══════════════════════════════════════════════════════ */}
        <section>
          <SectionHeader
            icon={ImageIcon}
            title="Gallery & Branding"
            description="Logo and cover photo for your business"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Logo Card */}
            <Card className={cn(!location.metadata?.logoUrl && "border-amber-500/20 bg-amber-500/5")}>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl overflow-hidden border border-white/10 bg-zinc-800 flex items-center justify-center shrink-0">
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
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-amber-500" />
                    )}
                    <span className="text-sm font-medium text-white">
                      {location.metadata?.logoUrl ? "Logo Uploaded" : "Logo Missing"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500">Square image, min 250x250px</p>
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
                    <button className="p-2 rounded-lg bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors">
                      <Camera className="h-4 w-4" />
                    </button>
                  }
                />
              </div>
            </Card>

            {/* Cover Card */}
            <Card className={cn(!location.metadata?.coverUrl && "border-amber-500/20 bg-amber-500/5")}>
              <div className="flex items-center gap-4">
                <div className="w-24 h-16 rounded-lg overflow-hidden border border-white/10 bg-zinc-800 flex items-center justify-center shrink-0">
                  {location.metadata?.coverUrl ? (
                    <Image
                      src={location.metadata.coverUrl}
                      alt="Cover"
                      width={96}
                      height={64}
                      className="object-cover w-full h-full"
                    />
                  ) : (
                    <ImageIcon className="h-6 w-6 text-zinc-600" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    {location.metadata?.coverUrl ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-amber-500" />
                    )}
                    <span className="text-sm font-medium text-white">
                      {location.metadata?.coverUrl ? "Cover Photo Set" : "Cover Missing"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500">16:9 ratio, min 1080x608px</p>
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
                    <button className="p-2 rounded-lg bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors">
                      <Camera className="h-4 w-4" />
                    </button>
                  }
                />
              </div>
            </Card>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════
            SOCIAL LINKS SECTION
        ═══════════════════════════════════════════════════════ */}
        <section>
          <SectionHeader
            icon={Share2}
            title="Social Profiles"
            description={`${socialCount} of ${socialPlatforms.length} connected`}
            action={{ label: "Manage", onClick: () => setSocialSheetOpen(true) }}
          />

          <Card>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 -m-4 p-4">
              {socialPlatforms.map(({ key, name, Icon, color }) => {
                const url = (location.socialProfiles as Record<string, string | null> | null)?.[key];
                const hasProfile = !!url;

                return (
                  <div
                    key={key}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-lg border transition-colors",
                      hasProfile
                        ? "border-white/10 bg-white/5"
                        : "border-dashed border-zinc-700 opacity-50"
                    )}
                  >
                    <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0", color)}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={cn("text-sm font-medium", hasProfile ? "text-white" : "text-zinc-500")}>
                        {name}
                      </p>
                      {hasProfile && (
                        <p className="text-xs text-zinc-500 truncate">
                          {url?.replace(/^https?:\/\/(www\.)?/, "")}
                        </p>
                      )}
                    </div>
                    {hasProfile ? (
                      <a
                        href={isValidUrl(url) ? url : '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
                        onClick={(e) => {
                          if (!isValidUrl(url)) {
                            e.preventDefault();
                            console.warn('Blocked potentially unsafe URL:', url);
                          }
                        }}
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <button
                        onClick={() => setSocialSheetOpen(true)}
                        className="p-1.5 rounded-md text-zinc-500 hover:text-primary hover:bg-primary/10 transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </section>
      </div>
    </ContextProvider>
  );
}
