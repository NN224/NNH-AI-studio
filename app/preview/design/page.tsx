import type { Metadata } from "next";
import type React from "react";
import { getLocations } from "@/app/data/locations";
import { ThemePreview } from "./_components/theme-preview";

// Hidden owner page for choosing the new look (signed-in only, not indexed).
export const metadata: Metadata = {
  title: "Theme preview",
  robots: { index: false, follow: false },
};

export default async function ThemePreviewPage(): Promise<React.ReactElement> {
  const data = await getLocations();
  const locationId = data?.locations[0]?.id ?? null;
  return <ThemePreview locationId={locationId} />;
}
