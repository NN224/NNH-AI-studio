"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Sparkles,
  MessageSquare,
  Palette,
  BookOpen,
  Shield,
} from "lucide-react";
import { toast } from "sonner";
import {
  SectionHeader,
  Card,
  EmptyState,
  PageSkeleton,
} from "@/components/locations/shared";
import { BrandDNAEditor } from "@/components/locations/brand-dna-editor";
import type { LocationSettings } from "@/lib/db/schema";

// ============================================================================
// Main Component
// ============================================================================

export default function BrandDNAPage() {
  const params = useParams();
  const locationId = params.id as string;

  const [settings, setSettings] = useState<LocationSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch Location Settings (which includes Brand DNA)
  useEffect(() => {
    async function fetchSettings() {
      try {
        const response = await fetch(`/api/locations/${locationId}/settings`);
        if (!response.ok) {
          if (response.status === 404) {
            // No settings yet - that's okay
            setSettings(null);
          } else {
            throw new Error("Failed to fetch settings");
          }
        } else {
          const data = await response.json();
          setSettings(data);
        }
      } catch (err) {
        console.error("Error fetching settings:", err);
        setError("Failed to load Brand DNA settings");
      } finally {
        setIsLoading(false);
      }
    }
    fetchSettings();
  }, [locationId]);

  if (isLoading) return <PageSkeleton />;

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <SectionHeader
        icon={Sparkles}
        title="Brand DNA"
        description="Configure how AI responds on behalf of your business"
      />

      {/* Error State */}
      {error && (
        <Card className="border-red-500/20 bg-red-500/5">
          <div className="p-4 text-center">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        </Card>
      )}

      {/* DNA Editor */}
      {!error && (
        <BrandDNAEditor
          locationId={locationId}
          initialSettings={settings}
        />
      )}

      {/* Info Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <MessageSquare className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h4 className="font-medium text-white">AI Review Responses</h4>
              <p className="text-xs text-zinc-500 mt-1">
                Your Brand DNA settings will be used when generating AI responses to customer reviews.
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/10">
              <BookOpen className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <h4 className="font-medium text-white">Knowledge Base</h4>
              <p className="text-xs text-zinc-500 mt-1">
                Add FAQs and common questions to help AI provide accurate answers about your business.
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-500/10">
              <Palette className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <h4 className="font-medium text-white">Voice & Tone</h4>
              <p className="text-xs text-zinc-500 mt-1">
                Define your brand's personality - professional, friendly, casual, or formal.
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-500/10">
              <Shield className="h-5 w-5 text-red-400" />
            </div>
            <div>
              <h4 className="font-medium text-white">Safety Rules</h4>
              <p className="text-xs text-zinc-500 mt-1">
                Set topics to avoid and control what AI should never mention in responses.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
