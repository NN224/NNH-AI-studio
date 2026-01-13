"use client";

import { useState, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { cn } from "@/lib/utils";
import { AppSidebar, FloatingSidebar } from "@/components/layout/app-sidebar";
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
}: DashboardLayoutClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Check if we're on a location detail page (has /locations/[id] pattern)
  const isLocationDetailPage =
    /^\/dashboard\/locations\/[^/]+/.test(pathname) &&
    pathname !== "/dashboard/locations";

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );

  const handleSignOut = useCallback(async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }, [supabase.auth, router]);

  const handleSidebarToggle = useCallback(() => {
    setSidebarOpen((prev) => !prev);
  }, []);

  const handleOpenSidebar = useCallback(() => {
    setSidebarOpen(true);
  }, []);

  const handleCloseSidebar = useCallback(() => {
    setSidebarOpen(false);
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col">
      {/* Beta Banner */}
      <BetaBanner />

      {/* Desktop Sidebar - overlay when opened from FloatingSidebar */}
      <div className="hidden lg:block">
        {sidebarOpen && (
          <AppSidebar
            isCollapsed={false}
            onToggle={handleCloseSidebar}
            userEmail={user.email}
          />
        )}
      </div>

      {/* Floating Sidebar - hidden on location detail pages */}
      {!isLocationDetailPage && (
        <FloatingSidebar
          onOpenSidebar={handleOpenSidebar}
          userEmail={user.email}
        />
      )}

      {/* Header - HIDDEN on location detail pages */}
      {!isLocationDetailPage && (
        <Header
          user={user}
          onSignOut={handleSignOut}
          sidebarCollapsed={!sidebarOpen}
          onSidebarToggle={handleSidebarToggle}
        />
      )}

      {/* Main Content */}
      <main
        className={cn(
          "flex-1 flex flex-col transition-all duration-300",
          // Adjust padding based on whether header is shown
          isLocationDetailPage ? "" : "pt-16",
          sidebarOpen ? "lg:pl-64" : "lg:pl-0",
        )}
      >
        {isLocationDetailPage ? (
          // Location detail pages: Full width, no container
          children
        ) : (
          // Other pages: Use container with padding
          <div className="container mx-auto p-6 flex-1">{children}</div>
        )}

        {/* Footer - Hide on location detail pages */}
        {!isLocationDetailPage && <DashboardFooter />}
      </main>
    </div>
  );
}
