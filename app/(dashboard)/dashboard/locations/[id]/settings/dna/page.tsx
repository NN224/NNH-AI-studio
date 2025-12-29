import { redirect } from "next/navigation";
import { BrandDNAEditor } from "@/components/locations/brand-dna-editor";
import { KnowledgeBaseManager } from "@/components/business-dna/knowledge-base-manager";
import { getLocationSettings } from "@/app/actions/location-settings";
import { getKnowledgeBase } from "@/app/actions/knowledge-base";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { db } from "@/lib/db";
import { businessDna } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

interface BrandDNAPageProps {
  params: Promise<{ id: string }>;
}

export default async function BrandDNAPage({ params }: BrandDNAPageProps) {
  const { id: locationId } = await params;

  if (!locationId) {
    redirect("/dashboard/locations");
  }

  // جلب البيانات الحالية لتعبئة الفورم (legacy settings.dna)
  const result = await getLocationSettings({ locationId });

  if (!result.success || !result.data) {
    redirect(`/dashboard/locations/${locationId}/business-info`);
  }

  const { settings } = result.data;

  // Load Business DNA from dedicated table
  const dnaRecord = await db.query.businessDna.findFirst({
    where: eq(businessDna.locationId, locationId),
  });

  // Load Knowledge Base entries if DNA exists
  interface KnowledgeEntry {
    id: string;
    question: string;
    answer: string;
    category: string | null;
    usageCount: number;
    confidenceScore: number;
    createdAt: Date;
    updatedAt: Date;
  }

  let knowledgeBaseEntries: KnowledgeEntry[] = [];
  if (dnaRecord) {
    const kbResult = await getKnowledgeBase({ dnaId: dnaRecord.id });
    if (kbResult.success && kbResult.data) {
      knowledgeBaseEntries = kbResult.data.entries;
    }
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <div className="mb-6 flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          asChild
        >
          <Link href={`/dashboard/locations/${locationId}/business-info`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Brand Intelligence</h1>
          <p className="text-muted-foreground">
            Configure your AI's personality and knowledge base.
          </p>
        </div>
      </div>

      <div className="space-y-8">
        {/* Legacy Brand DNA Editor */}
        <BrandDNAEditor
          locationId={locationId}
          initialSettings={settings}
        />

        {/* New Knowledge Base Manager */}
        {dnaRecord && (
          <div className="mt-8">
            <KnowledgeBaseManager
              dnaId={dnaRecord.id}
              entries={knowledgeBaseEntries}
              onUpdate={() => {
                // Will be handled by revalidatePath in actions
              }}
            />
          </div>
        )}

        {!dnaRecord && (
          <div className="rounded-lg border border-dashed p-8 text-center">
            <p className="text-sm text-muted-foreground">
              Business DNA will be automatically created when you sync this location.
              Please sync your locations from Google Business Profile.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

