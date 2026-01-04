"use client";

import { useState, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { cn } from "@/lib/utils";
import { AppSidebar, FloatingSidebar } from "@/components/layout/app-sidebar";
import { Header } from "@/components/layout/header";
import { BetaBanner } from "@/components/layout/beta-banner";
import { DashboardFooter } from "@/components/layout/dashboard-footer";
import { AiRightSidebar } from "@/components/layout/ai-right-sidebar";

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
  const isLocationDetailPage = /^\/dashboard\/locations\/[^/]+/.test(pathname) &&
    pathname !== "/dashboard/locations";

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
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
    <div className="min-h-screen bg-background">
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

      {/* Floating Sidebar - always visible on desktop */}
      <FloatingSidebar onOpenSidebar={handleOpenSidebar} userEmail={user.email} />

      {/* Header - HIDDEN on location detail pages */}
      {!isLocationDetailPage && (
        <Header
          user={user}
          onSignOut={handleSignOut}
          sidebarCollapsed={!sidebarOpen}
          onSidebarToggle={handleSidebarToggle}
        />
      )}

      {/* 3-Column Layout: [Left Sidebar] [Main Content] [AI Right Sidebar] */}
      <div className="flex">
        {/* Main Content - Fluid width with right padding for AI sidebar on desktop */}
        <main
          className={cn(
            "min-h-screen transition-all duration-300 flex-1",
            // Adjust padding based on whether header is shown
            isLocationDetailPage ? "pt-8" : "pt-24",
            sidebarOpen ? "lg:pl-64" : "lg:pl-0",
            // Add right padding to account for fixed AI sidebar (320px = w-80)
            "lg:pr-80"
          )}
        >
          <div className={cn(
            "container mx-auto pb-12",
            isLocationDetailPage ? "p-0" : "p-6"
          )}>
            {children}
          </div>

          {/* Footer */}
          <DashboardFooter />
        </main>

        {/* AI Co-Pilot Right Sidebar - Fixed position, always visible on desktop */}
        <AiRightSidebar />
      </div>
    </div>
  );
}