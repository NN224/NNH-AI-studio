"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BrandDNAEditor } from "@/components/locations/brand-dna-editor";
import { getLocationSettings } from "@/app/actions/location-settings";
import type { LocationSettings } from "@/lib/db/schema";
import { toast } from "sonner";

export default function BrandDNAPage() {
  const params = useParams();
  const router = useRouter();
  const locationId = params.id as string;
  const [settings, setSettings] = useState<LocationSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadSettings() {
      if (!locationId) {
        toast.error("Location ID is required");
        router.push("/dashboard/locations");
        return;
      }

      try {
        const result = await getLocationSettings({ locationId });
        
        if (!result.success || !result.data) {
          throw new Error(result.error || "Failed to load settings");
        }

        setSettings(result.data.settings);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to load settings");
        router.push(`/dashboard/locations/${locationId}/business-info`);
      } finally {
        setIsLoading(false);
      }
    }

    loadSettings();
  }, [locationId, router]);

  if (isLoading) {
    return (
      <div className="container mx-auto py-8 px-4 max-w-6xl">
        <div className="mb-6">
          <Skeleton className="h-10 w-64 mb-2" />
          <Skeleton className="h-4 w-96" />
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <div className="mb-6 flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.push(`/dashboard/locations/${locationId}/business-info`)}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Brand DNA Settings</h1>
          <p className="text-muted-foreground">
            Configure your business voice and AI personality
          </p>
        </div>
      </div>

      <BrandDNAEditor locationId={locationId} initialSettings={settings} />
    </div>
  );
}

