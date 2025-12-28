import { redirect } from "next/navigation";
import { BrandDNAEditor } from "@/components/locations/brand-dna-editor";
import { getLocationSettings } from "@/app/actions/location-settings";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

interface BrandDNAPageProps {
  params: Promise<{ id: string }>;
}

export default async function BrandDNAPage({ params }: BrandDNAPageProps) {
  const { id: locationId } = await params;

  if (!locationId) {
    redirect("/dashboard/locations");
  }

  // جلب البيانات الحالية لتعبئة الفورم
  const result = await getLocationSettings({ locationId });

  if (!result.success || !result.data) {
    redirect(`/dashboard/locations/${locationId}/business-info`);
  }

  const { settings } = result.data;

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

      <BrandDNAEditor 
        locationId={locationId} 
        initialSettings={settings} 
      />
    </div>
  );
}

