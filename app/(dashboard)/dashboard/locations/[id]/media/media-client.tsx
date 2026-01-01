"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, ImageIcon, Trash2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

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

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <Skeleton key={i} className="aspect-square w-full rounded-xl bg-zinc-800" />
        ))}
      </div>
    );
  }

  if (galleryImages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="mb-4 rounded-full bg-zinc-800 p-4">
          <ImageIcon className="h-8 w-8 text-zinc-500" />
        </div>
        <h3 className="text-lg font-semibold text-white mb-2">No Photos Yet</h3>
        <p className="text-sm text-zinc-400 max-w-md">
          Upload photos to showcase your business. Photos help customers understand what you offer.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {galleryImages.map((item) => (
        <div
          key={item.name}
          className={cn(
            "group relative aspect-square overflow-hidden rounded-xl",
            "bg-zinc-800 border border-white/10",
            "hover:border-primary/50 transition-all duration-300"
          )}
        >
          <Image
            src={item.googleUrl}
            alt="Gallery Image"
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 768px) 50vw, 33vw"
          />

          {/* Category Badge */}
          {item.category && (
            <div className="absolute top-2 left-2 px-2 py-1 rounded-md bg-black/60 backdrop-blur-sm">
              <span className="text-[10px] font-medium text-white uppercase tracking-wider">
                {item.category.replace(/_/g, ' ')}
              </span>
            </div>
          )}

          {/* Hover Overlay */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors duration-300" />
        </div>
      ))}
    </div>
  );
}
