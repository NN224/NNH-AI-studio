"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Header } from "@/components/layout/header";
import { BetaBanner } from "@/components/layout/beta-banner";
import { DashboardFooter } from "@/components/layout/dashboard-footer";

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

  // Settings and the owner console lay out their own columns (no container).
  const isFullWidthPage =
    pathname === "/dashboard/settings" ||
    pathname.startsWith("/dashboard/owner");

  // One shell for every page: header, a scrolling content area, and the footer
  // pinned under it, so the footer never moves or disappears between pages.
  return (
    <div className="dashboard-theme bg-ui-1 flex h-dvh flex-col overflow-hidden">
      <BetaBanner />

      {/* Location pages bring their own header and tabs */}
      {!isLocationDetailPage && <Header user={user} />}

      <main
        className={cn(
          "flex min-h-0 flex-1 flex-col",
          !isLocationDetailPage && "pt-16",
        )}
      >
        {isLocationDetailPage ? (
          // Location pages scroll inside (tabs stay fixed, the assistant pins its composer).
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        ) : (
          <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto">
            {isFullWidthPage ? (
              children
            ) : (
              <div className="container mx-auto flex flex-1 flex-col p-6">
                {children}
              </div>
            )}
          </div>
        )}
        <DashboardFooter />
      </main>
    </div>
  );
}
