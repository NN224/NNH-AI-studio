// import { Analytics } from "@vercel/analytics/react";
// import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata } from "next";
import type React from "react";
// import { inter } from "@/lib/fonts";
// import { WebSocketBlocker } from "@/components/websocket-blocker";
import "./globals.css";

// import { getBaseUrl } from "@/lib/utils/env-url";

export const metadata: Metadata = {
  // metadataBase: new URL(getBaseUrl()),
  title: "NNH AI Studio - Google My Business & YouTube Management Platform",
  description:
    "Manage your Google My Business locations, YouTube channel, reviews, and content with AI-powered tools",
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
    <html className="dark" lang="en" suppressHydrationWarning>
      <body
        className={`min-h-screen bg-background font-sans antialiased`}
        suppressHydrationWarning
      >
        {/* <WebSocketBlocker /> */}
        {children}
        {/* {process.env.VERCEL_URL && (
          <>
            <SpeedInsights />
            <Analytics />
          </>
        )} */}
      </body>
    </html>
  );
}
