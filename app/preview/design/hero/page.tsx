import type { Metadata } from "next";
import type React from "react";
import { SiteHeader } from "@/components/marketing";
import { HeroLight } from "./_components/hero-light";

// Owner preview of the glass homepage hero, under the real site header. Not linked anywhere.
export const metadata: Metadata = {
  title: "Hero preview",
  robots: { index: false, follow: false },
};

export default function HeroPreviewPage(): React.ReactElement {
  return (
    <main className="min-h-screen bg-background">
      <SiteHeader />
      <HeroLight />
    </main>
  );
}
