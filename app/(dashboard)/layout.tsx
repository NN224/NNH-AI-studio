import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { profiles, googleAccounts } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { DashboardLayoutClient } from "./layout-client";
import { logError, logWarn } from "@/lib/logger";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}): Promise<React.ReactElement> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  let profile;
  try {
    profile = await db.query.profiles.findFirst({
      where: eq(profiles.id, user.id),
      columns: {
        onboardingCompleted: true,
        fullName: true,
        avatarUrl: true,
      },
    });
  } catch (dbError) {
    logError("[Dashboard Layout] Database query failed:", dbError);
    // If database is unavailable, redirect to login with error
    redirect("/login?error=database_unavailable");
  }

  if (!profile) {
    logWarn("[Dashboard Layout] Profile not found for user", {
      userId: user.id,
    });
    redirect("/login?error=profile_not_found");
  }

  // Get current path to avoid redirect loops (x-pathname set by middleware)
  // Use multiple sources: some RSC/prefetch requests may not propagate custom headers
  const headersList = await headers();
  const pathnameRaw =
    ((headersList.get("x-pathname") ?? "").trim() !== ""
      ? headersList.get("x-pathname")
      : (headersList.get("x-invoke-path") ?? "").trim() !== ""
        ? headersList.get("x-invoke-path")
        : (headersList.get("next-url") ?? "").trim() !== ""
          ? headersList.get("next-url")
          : headersList.get("x-url")) ?? "";
  const pathname = pathnameRaw.startsWith("http")
    ? new URL(pathnameRaw).pathname
    : pathnameRaw;
  const referer = headersList.get("referer") ?? "";

  // Check if we're on settings page — MUST prevent redirect when already there
  // If we cannot determine path (empty headers), assume settings to avoid redirect storm
  const canDeterminePath = pathname.length > 0 || referer.length > 0;
  const isSettingsPage =
    !canDeterminePath ||
    pathname.includes("/dashboard/settings") ||
    referer.includes("/dashboard/settings");

  // Fetch Google account including status to verify it's actually connected
  let googleAccount;
  try {
    googleAccount = await db.query.googleAccounts.findFirst({
      where: eq(googleAccounts.profileId, user.id),
      columns: {
        id: true,
        status: true, // ensure we only count connected accounts
      },
    });
  } catch (dbError) {
    logError("[Dashboard Layout] Google account query failed:", dbError);
    // Continue without Google account info - will redirect to onboarding
    googleAccount = null;
  }

  const hasConnectedAccount =
    Boolean(googleAccount) &&
    googleAccount !== null &&
    googleAccount !== undefined &&
    googleAccount.status === "connected";
  const hasExpiredAccount =
    Boolean(googleAccount) &&
    googleAccount !== null &&
    googleAccount !== undefined &&
    googleAccount.status === "expired";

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

  return (
    <DashboardLayoutClient user={userInfo}>{children}</DashboardLayoutClient>
  );
}
