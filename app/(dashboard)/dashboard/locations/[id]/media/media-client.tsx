"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, Image as ImageIcon, Camera } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { MediaUploader } from "@/components/locations/media-uploader";
import { Button } from "@/components/ui/button";

interface MediaItem {
  name: string;
  googleUrl: string;
  category?: string;
}

interface MediaClientProps {
  location: {
    id: string;
    locationName: string;
    logoUrl: string | null;
    coverUrl: string | null;
  };
}

export function MediaClient({ location }: MediaClientProps) {
  const [galleryImages, setGalleryImages] = useState<MediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch Live Gallery from the API Route
  useEffect(() => {
    async function fetchGallery() {
      try {
        const res = await fetch(`/api/google/locations/${location.id}/media`);
        if (!res.ok) throw new Error("Failed to fetch media");
        const data = await res.json();
        setGalleryImages(data.mediaItems || []);
      } catch (err) {
        console.error("Gallery fetch error:", err);
        setError("Could not load gallery images.");
      } finally {
        setIsLoading(false);
      }
    }

    fetchGallery();
  }, [location.id]);

  return (
    <Tabs defaultValue="identity" className="space-y-4">
      <TabsList>
        <TabsTrigger value="identity">Brand Identity</TabsTrigger>
        <TabsTrigger value="gallery">Photo Gallery</TabsTrigger>
      </TabsList>

      {/* --- Tab 1: Identity (Fast DB Data) --- */}
      <TabsContent value="identity" className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2">
          {/* Logo Card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Logo</CardTitle>
                <CardDescription>
                  Your business icon on Google Maps.
                </CardDescription>
              </div>
              <MediaUploader
                locationId={location.id}
                category="PROFILE"
                currentImageUrl={location.logoUrl}
                title="Upload Logo"
                description="Upload a square image for your logo"
                aspectRatio="square"
                minWidth={250}
                minHeight={250}
                trigger={
                  <Button variant="outline" size="sm">
                    <Camera className="mr-2 h-4 w-4" />
                    Change
                  </Button>
                }
              />
            </CardHeader>
            <CardContent className="flex justify-center p-6">
              {location.logoUrl ? (
                <div className="relative h-48 w-48 overflow-hidden rounded-full border-4 border-muted">
                  <Image
                    src={location.logoUrl}
                    alt="Logo"
                    fill
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="flex h-48 w-48 items-center justify-center rounded-full bg-muted">
                  <ImageIcon className="h-12 w-12 text-muted-foreground" />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Cover Card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Cover Photo</CardTitle>
                <CardDescription>
                  The main image displayed on your listing.
                </CardDescription>
              </div>
              <MediaUploader
                locationId={location.id}
                category="COVER"
                currentImageUrl={location.coverUrl}
                title="Upload Cover Photo"
                description="Upload a wide image for your cover"
                aspectRatio="video"
                minWidth={1024}
                minHeight={576}
                trigger={
                  <Button variant="outline" size="sm">
                    <Camera className="mr-2 h-4 w-4" />
                    Change
                  </Button>
                }
              />
            </CardHeader>
            <CardContent className="flex justify-center p-6">
              {location.coverUrl ? (
                <div className="relative aspect-video w-full overflow-hidden rounded-lg border">
                  <Image
                    src={location.coverUrl}
                    alt="Cover"
                    fill
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="flex aspect-video w-full items-center justify-center rounded-lg bg-muted">
                  <ImageIcon className="h-12 w-12 text-muted-foreground" />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </TabsContent>

      {/* --- Tab 2: Gallery (Live API Data) --- */}
      <TabsContent value="gallery">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="aspect-square w-full rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {galleryImages.map((item) => (
              <div
                key={item.name}
                className="group relative aspect-square overflow-hidden rounded-xl bg-muted"
              >
                <Image
                  src={item.googleUrl}
                  alt="Gallery Image"
                  fill
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  sizes="(max-width: 768px) 50vw, 33vw"
                />
              </div>
            ))}
            {galleryImages.length === 0 && (
              <div className="col-span-full py-10 text-center text-muted-foreground">
                No gallery photos found on Google.
              </div>
            )}
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}
