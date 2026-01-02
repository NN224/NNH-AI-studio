import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { profiles, googleAccounts } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { DashboardLayoutClient } from "./layout-client";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const profile = await db.query.profiles.findFirst({
    where: eq(profiles.id, user.id),
    columns: {
      onboardingCompleted: true,
      fullName: true,
      avatarUrl: true,
    },
  });

  if (!profile) {
    redirect("/login");
  }

  // Get current path to avoid redirect loops
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") || headersList.get("x-invoke-path") || "";
  const isSettingsPage = pathname.includes("/dashboard/settings");

  // Fetch Google account including status to verify it's actually connected
  const googleAccount = await db.query.googleAccounts.findFirst({
    where: eq(googleAccounts.profileId, user.id),
    columns: {
      id: true,
      status: true, // ensure we only count connected accounts
    },
  });

  const hasConnectedAccount = !!googleAccount && googleAccount.status === "connected";
  const hasExpiredAccount = !!googleAccount && googleAccount.status === "expired";

  // STRICT MODE: Require both connected account AND completed onboarding
  // This ensures users go through the sync flow before accessing dashboard
  // Skip redirects if already on settings page to avoid infinite loop

  // Check 1: Token expired - needs to reconnect
  if (hasExpiredAccount && !isSettingsPage) {
    redirect("/dashboard/settings?error=token_expired");
  }

  // Check 2: No connected account or disconnected
  if (!hasConnectedAccount && !isSettingsPage) {
    if (!profile.onboardingCompleted) {
      redirect("/onboarding");
    } else {
      // User was onboarded before but connection is now missing/disconnected
      redirect("/dashboard/settings?error=google_disconnected");
    }
  }

  // Check 3: Has connected account but onboarding not completed
  // Force users to complete the onboarding/sync flow first
  if (!profile.onboardingCompleted && !isSettingsPage) {
    redirect("/onboarding?connected=1");
  }

  // Extract user info for the client component
  // Priority: profiles table (user uploaded) > user_metadata (Google OAuth)
  const userInfo = {
    email: user.email,
    name: profile.fullName ?? user.user_metadata?.full_name ?? null,
    avatarUrl: profile.avatarUrl ?? user.user_metadata?.avatar_url ?? null,
  };

  return <DashboardLayoutClient user={userInfo}>{children}</DashboardLayoutClient>;
}
