"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Header } from "@/components/layout/header";
import { BetaBanner } from "@/components/layout/beta-banner";

interface DashboardLayoutClientProps {
  children: React.ReactNode;
  user: {
    email?: string | null;
    name?: string | null;
    avatarUrl?: string | null;
  };
}

export function DashboardLayoutClient({
  children,
  user,
}: DashboardLayoutClientProps): React.ReactElement {
  const pathname = usePathname();

  useEffect((): (() => void) => {
    document.body.classList.add("dashboard-theme");

    return (): void => {
      document.body.classList.remove("dashboard-theme");
    };
  }, []);

  // Check if we're on a location detail page (has /locations/[id] pattern)
  const isLocationDetailPage =
    /^\/dashboard\/locations\/[^/]+/.test(pathname) &&
    pathname !== "/dashboard/locations";

  // Check if we're on settings page (needs full width layout)
  const isSettingsPage = pathname === "/dashboard/settings";

  // Full-width pages don't need container wrapper
  const isFullWidthPage = isLocationDetailPage || isSettingsPage;

  return (
    <div
      className={cn(
        "dashboard-theme bg-ui-1 flex flex-col",
        // Location pages keep their header and tabs fixed and scroll inside
        // (the assistant needs a definite height to pin its composer).
        isLocationDetailPage ? "h-dvh overflow-hidden" : "min-h-screen",
      )}
    >
      {/* Beta Banner */}
      <BetaBanner />

      {/* Header - HIDDEN on location detail pages */}
      {!isLocationDetailPage && <Header user={user} />}

      {/* Main Content */}
      <main
        className={cn(
          "flex-1 flex flex-col transition-all duration-300",
          // Adjust padding based on whether header is shown
          isLocationDetailPage ? "min-h-0" : "pt-16",
        )}
      >
        {isFullWidthPage ? (
          // Location detail & Settings pages: Full width, no container
          children
        ) : (
          // Other pages: Use container with padding, flex-col so footer pins to bottom
          <div className="container mx-auto p-6 flex-1 flex flex-col">
            {children}
          </div>
        )}
      </main>
    </div>
  );
}
