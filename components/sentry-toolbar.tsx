"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

// Only show toolbar to owner in development/staging
const OWNER_EMAIL = "admin@nnh.ae";

declare global {
  interface Window {
    SentryToolbar?: {
      init: (config: {
        organizationSlug: string;
        projectIdOrSlug: string;
        environment?: string;
        placement?: "right-edge" | "bottom-right-corner";
        theme?: "system" | "dark" | "light";
        sentryOrigin?: string;
      }) => () => void;
    };
  }
}

export function SentryToolbar() {
  const [isOwner, setIsOwner] = useState(false);
  const isDev = process.env.NODE_ENV === "development";
  
  // Check if current user is owner
  useEffect(() => {
    const checkUser = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.email === OWNER_EMAIL) {
        setIsOwner(true);
      }
    };
    checkUser();
  }, []);

  // Only show toolbar to owner in dev
  const shouldShowToolbar = isOwner && isDev;

  useEffect(() => {
    if (!shouldShowToolbar) return;

    let unmount: (() => void) | undefined;

    // Load Sentry Toolbar from CDN
    const script = document.createElement("script");
    script.src = "https://browser.sentry-cdn.com/sentry-toolbar/latest/toolbar.min.js";
    script.async = true;
    script.onload = () => {
      if (window.SentryToolbar) {
        unmount = window.SentryToolbar.init({
          organizationSlug: "nnh-ai-studio",
          projectIdOrSlug: "nnh-ai-studio",
          environment: process.env.NODE_ENV,
          placement: "bottom-right-corner",
          theme: "system",
          sentryOrigin: "https://nnh-ai-studio.sentry.io",
        });
      }
    };
    document.head.appendChild(script);

    return () => {
      // Cleanup
      if (unmount) unmount();
      const existingScript = document.querySelector(
        'script[src*="sentry-toolbar"]'
      );
      if (existingScript) {
        existingScript.remove();
      }
    };
  }, [shouldShowToolbar]);

  // Don't render anything, the toolbar injects itself
  return null;
}
