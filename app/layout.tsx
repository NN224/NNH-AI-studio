import type { Metadata } from "next";
import type React from "react";
import { Providers } from "./providers";
import { cn } from "@/lib/utils";
import "./globals.css";

export const metadata: Metadata = {
  title: "NNH AI Studio - Google My Business & YouTube Management Platform",
  description:
    "Manage your Google My Business locations, YouTube channel, reviews, and content with AI-powered tools",
  keywords: [
    "Google Business Profile",
    "GMB Management",
    "Review Management",
    "Local SEO",
    "AI Reviews",
  ],
  authors: [{ name: "NNH AI Studio" }],
  icons: {
    icon: [
      { url: "/favicon.png", sizes: "any" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
    shortcut: "/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={cn(
          "min-h-screen bg-background font-sans antialiased"
        )}
        suppressHydrationWarning
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}