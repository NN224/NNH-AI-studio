import type { Metadata } from "next";
import type React from "react";
import { Inter, Tajawal } from "next/font/google";
import NextTopLoader from "nextjs-toploader";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { Providers } from "./providers";
import { cn } from "@/lib/utils";
import { isRTL, type Locale } from "@/lib/i18n/locale";
import { SITE_BASE_URL } from "@/lib/i18n/site-locale";
import { ChatWidget } from "@/components/chat-widget";
import { JsonLd } from "@/components/seo/json-ld";
import {
  GoogleTagManagerNoScript,
  GoogleTagManagerScript,
  getGtmId,
} from "@/components/seo/google-tag-manager";
import "./globals.css";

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

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");

  return {
    metadataBase: new URL(SITE_BASE_URL),
    title: {
      default: t("default_title"),
      template: t("title_template"),
    },
    description: t("default_description"),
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
      locale: locale === "ar" ? "ar_AE" : "en_US",
      alternateLocale: locale === "ar" ? "en_US" : "ar_AE",
      url: SITE_BASE_URL,
      siteName: t("site_name"),
      title: t("default_title"),
      description: t("default_description"),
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
      title: t("default_title"),
      description: t("default_description"),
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
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): Promise<React.JSX.Element> {
  const locale = (await getLocale()) as Locale;
  const messages = await getMessages();
  const dir = isRTL(locale) ? "rtl" : "ltr";
  const gtmId = getGtmId();
  // Glass is the dashboard's only look (docs/decisions/2026-10-24-glass-default-for-dashboard.md).
  // Set on the server so the first paint is right; x-pathname comes from the middleware.
  const pathname = (await headers()).get("x-pathname") ?? "";
  const isDashboard =
    pathname.startsWith("/dashboard") || pathname.startsWith("/preview/design");

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "NNH AI Studio",
    url: SITE_BASE_URL,
    logo: `${SITE_BASE_URL}/nnh-logo.png`,
    inLanguage: locale,
    sameAs: [],
  };

  return (
    <html
      lang={locale}
      dir={dir}
      className={cn(inter.variable, tajawal.variable)}
      data-theme={isDashboard ? "glass" : undefined}
      data-mode={isDashboard ? "light" : undefined}
      suppressHydrationWarning
    >
      <head>
        {/* Theme preview (owner only): ?theme=paper|night applies a candidate theme to this
            page before paint. Glass is the dashboard default, so it needs no parameter. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=new URLSearchParams(location.search).get('theme');var m={paper:'light',night:'dark'};if(m[t]){var h=document.documentElement;h.setAttribute('data-theme',t);h.setAttribute('data-mode',m[t]);}}catch(e){}",
          }}
        />
      </head>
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
