import { redirect } from "next/navigation";
import { getOrSyncLocationsAction } from "@/app/actions/locations";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, MapPin, ArrowRight } from "lucide-react";
import Link from "next/link";

export default async function BrandDNAPage() {
  // جلب جميع locations للمستخدم
  const result = await getOrSyncLocationsAction({});

  if (!result.success || !result.data) {
    redirect("/dashboard/locations");
  }

  const locations = result.data.locations;

  // إذا لم يكن هناك locations، redirect إلى Locations page
  if (locations.length === 0) {
    redirect("/dashboard/locations");
  }

  // إذا كان location واحد فقط، redirect مباشر
  if (locations.length === 1) {
    redirect(`/dashboard/locations/${locations[0].id}/settings/dna`);
  }

  // إذا كان locations متعددة، عرض صفحة الاختيار
  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-purple-600 to-blue-600">
            <Sparkles className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Brand DNA</h1>
            <p className="text-muted-foreground">
              Configure AI personality and knowledge base for your locations
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Select a Location</CardTitle>
            <CardDescription>
              Choose a location to configure its Brand DNA settings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              {locations.map((location) => (
                <Link
                  key={location.id}
                  href={`/dashboard/locations/${location.id}/settings/dna`}
                >
                  <Card className="hover:bg-accent transition-colors cursor-pointer">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                            <MapPin className="h-5 w-5 text-muted-foreground" />
                          </div>
                          <div>
                            <h3 className="font-semibold">{location.locationName}</h3>
                            {location.primaryCategory && (
                              <p className="text-sm text-muted-foreground">
                                {location.primaryCategory}
                              </p>
                            )}
                          </div>
                        </div>
                        <ArrowRight className="h-5 w-5 text-muted-foreground" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

