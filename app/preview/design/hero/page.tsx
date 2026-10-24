import type { Metadata } from "next";
import type React from "react";
import { SiteHeader } from "@/components/marketing";
import { HeroLight } from "./_components/hero-light";

// Owner preview of the glass homepage hero, under the real site header. Not linked anywhere.
// Default picture is the light Google phone; ?v=window shows the reviews-inbox alternative.
export const metadata: Metadata = {
  title: "Hero preview",
  robots: { index: false, follow: false },
};

export default async function HeroPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ v?: string }>;
}): Promise<React.ReactElement> {
  const { v } = await searchParams;
  return (
    <main className="min-h-screen bg-background">
      <SiteHeader />
      <HeroLight visual={v === "window" ? "window" : "phone"} />
    </main>
  );
}
