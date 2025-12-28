"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true); // Default: collapsed (FloatingSidebar visible)
  const [sidebarOpen, setSidebarOpen] = useState(false); // State for overlay sidebar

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
    setSidebarCollapsed((prev) => !prev);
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
          />
        )}
      </div>

      {/* Floating Sidebar - always visible on desktop */}
      <FloatingSidebar onOpenSidebar={handleOpenSidebar} />

      {/* Header */}
      <Header
        user={user}
        onSignOut={handleSignOut}
        sidebarCollapsed={sidebarCollapsed}
        onSidebarToggle={handleSidebarToggle}
      />

      {/* Main Content */}
      {/* pt-24 = 96px (Beta Banner 32px + Header 64px) to prevent content overlap */}
      <main
        className={cn(
          "min-h-screen pt-24 transition-all duration-300",
          sidebarOpen ? "lg:pl-64" : "lg:pl-0"
        )}
      >
        <div className="container mx-auto p-6 pb-12">{children}</div>
        
        {/* Footer */}
        <DashboardFooter />
      </main>
    </div>
  );
}
