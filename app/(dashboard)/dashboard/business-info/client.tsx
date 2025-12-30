"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { 
  Building2, 
  MapPin, 
  ChevronRight,
  Search,
  Star,
  AlertCircle
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { sanitizeUrl } from "@/lib/utils";

export interface BusinessInfoLocation {
  id: string;
  locationName: string;
  primaryCategory: string | null;
  address: {
    addressLines?: string[] | null;
    locality?: string | null;
    administrativeArea?: string | null;
    postalCode?: string | null;
    regionCode?: string | null;
  } | null;
  metadata?: {
    logoUrl?: string | null;
  } | null;
  averageRating?: number | null;
  websiteUrl?: string | null;
}

interface BusinessInfoLocationSelectorProps {
  locations: BusinessInfoLocation[];
  error?: string | null;
}

export function BusinessInfoLocationSelector({ 
  locations, 
  error 
}: BusinessInfoLocationSelectorProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  const filteredLocations = locations.filter((loc) =>
    loc.locationName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleLocationClick = (locationId: string) => {
    router.push(`/dashboard/locations/${locationId}/business-info`);
  };

  return (
    <div className="min-h-screen bg-zinc-950 p-6">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-2xl font-bold text-white mb-2">Business Information</h1>
          <p className="text-zinc-400">
            Select a location to edit its business information
          </p>
        </motion.div>

        {/* Error State */}
        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4"
          >
            <AlertCircle className="h-5 w-5 text-red-400" />
            <p className="text-sm text-red-400">{error}</p>
          </motion.div>
        )}

        {/* Search */}
        {locations.length > 3 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-6"
          >
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <Input
                placeholder="Search locations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-zinc-900 border-zinc-800"
              />
            </div>
          </motion.div>
        )}

        {/* Locations List */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="space-y-3"
        >
          {filteredLocations.length === 0 ? (
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
              <Building2 className="mx-auto h-12 w-12 text-zinc-600 mb-3" />
              <p className="text-zinc-400">
                {searchQuery ? "No locations found" : "No locations yet"}
              </p>
              {!searchQuery && (
                <p className="text-sm text-zinc-500 mt-2">
                  Go to Locations to sync your Google Business locations
                </p>
              )}
            </div>
          ) : (
            filteredLocations.map((location, index) => (
              <motion.button
                key={location.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 * index }}
                onClick={() => handleLocationClick(location.id)}
                className="w-full flex items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-left transition-all hover:border-primary/50 hover:bg-zinc-900 group"
              >
                {/* Logo */}
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-zinc-800">
                  {sanitizeUrl(location.metadata?.logoUrl) ? (
                    <img
                      src={sanitizeUrl(location.metadata?.logoUrl)!}
                      alt={location.locationName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/30 to-primary/10">
                      <span className="text-xl font-bold text-primary">
                        {location.locationName.charAt(0)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-white truncate">
                    {location.locationName}
                  </h3>
                  <p className="text-sm text-zinc-500 truncate">
                    {location.primaryCategory || "Business"}
                  </p>
                  <div className="flex items-center gap-3 mt-1">
                    {location.address && (
                      <span className="flex items-center gap-1 text-xs text-zinc-600">
                        <MapPin className="h-3 w-3" />
                        {location.address.locality || location.address.administrativeArea}
                      </span>
                    )}
                    {location.averageRating && (
                      <span className="flex items-center gap-1 text-xs text-amber-500">
                        <Star className="h-3 w-3 fill-current" />
                        {location.averageRating.toFixed(1)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Arrow */}
                <ChevronRight className="h-5 w-5 text-zinc-600 group-hover:text-primary transition-colors" />
              </motion.button>
            ))
          )}
        </motion.div>
      </div>
    </div>
  );
}
