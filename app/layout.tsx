import type { Metadata } from "next";
import type React from "react";
import { Inter, Tajawal } from "next/font/google";
import NextTopLoader from "nextjs-toploader";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { Providers } from "./providers";
import { cn } from "@/lib/utils";
import { isRTL, type Locale } from "@/lib/i18n/locale";
import { ChatWidget } from "@/components/chat-widget";
import { JsonLd } from "@/components/seo/json-ld";
import {
  GoogleTagManagerNoScript,
  GoogleTagManagerScript,
  getGtmId,
} from "@/components/seo/google-tag-manager";
import "./globals.css";

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "NNH AI Studio",
  url: "https://nnh.ae",
  logo: "https://nnh.ae/nnh-logo.png",
  sameAs: [
    // TODO: Add social media URLs when created
    // "https://twitter.com/nnhaistudio",
    // "https://www.linkedin.com/company/nnh-ai-studio",
    // "https://www.instagram.com/nnhaistudio",
  ],
};

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const tajawal = Tajawal({
  subsets: ["arabic"],
  weight: ["200", "300", "400", "500", "700", "800", "900"],
  variable: "--font-arabic",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "NNH AI Studio - AI-Powered Local SEO & GMB Management",
    template: "%s | NNH AI Studio",
  },
  description:
    "AI-powered platform for Google Business Profile management, automated review responses, local SEO optimization, and multi-location brand management. Boost your local search rankings.",
  keywords: [
    "Google Business Profile",
    "GMB Management",
    "Review Management",
    "Local SEO",
    "AI Reviews",
    "Local Search Optimization",
    "Multi-location SEO",
    "Google Maps Ranking",
    "Reputation Management",
    "AI Review Response",
  ],
  authors: [{ name: "NNH AI Studio" }],
  creator: "NNH AI Studio",
  publisher: "NNH AI Studio",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://nnh.ae",
    siteName: "NNH AI Studio",
    title: "NNH AI Studio - AI-Powered Local SEO & GMB Management",
    description:
      "AI-powered platform for Google Business Profile management, automated review responses, and local SEO optimization for multi-location brands.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "NNH AI Studio - Local SEO Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "NNH AI Studio - AI-Powered Local SEO & GMB Management",
    description:
      "AI-powered platform for Google Business Profile management, automated review responses, and local SEO optimization.",
    images: ["/og-image.png"],
  },
  icons: {
    icon: [
      { url: "/favicon.png", sizes: "any" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
    shortcut: "/favicon.png",
  },
  metadataBase: new URL("https://nnh.ae"),
  alternates: {
    canonical: "https://nnh.ae",
    languages: {
      en: "https://nnh.ae",
      ar: "https://nnh.ae/ar",
      "x-default": "https://nnh.ae",
    },
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): Promise<React.JSX.Element> {
  const locale = (await getLocale()) as Locale;
  const messages = await getMessages();
  const dir = isRTL(locale) ? "rtl" : "ltr";
  const gtmId = getGtmId();

  return (
    <html
      lang={locale}
      dir={dir}
      className={cn(inter.variable, tajawal.variable)}
      suppressHydrationWarning
    >
      <head />
      <body
        className={cn("min-h-screen bg-background font-sans antialiased")}
        suppressHydrationWarning
      >
        {gtmId !== null ? <GoogleTagManagerNoScript gtmId={gtmId} /> : null}
        {gtmId !== null ? <GoogleTagManagerScript gtmId={gtmId} /> : null}
        <JsonLd data={organizationSchema} />
        <NextTopLoader
          color="#F97316"
          height={3}
          showSpinner={false}
          shadow="0 0 10px #F97316, 0 0 5px #F97316"
        />
        <NextIntlClientProvider locale={locale} messages={messages}>
          <Providers>{children}</Providers>
          <ChatWidget />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
