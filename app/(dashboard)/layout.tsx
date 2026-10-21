import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getCachedAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { profiles, googleAccounts } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { DashboardLayoutClient } from "./layout-client";
import { HardRedirect } from "./_components/hard-redirect";
import { logError, logWarn } from "@/lib/logger";
import {
  hasConnectedGoogleAccount,
  hasExpiredGoogleAccount,
} from "@/lib/auth/google-account-utils";
import { isOwnerEmail } from "@/lib/config/owner";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}): Promise<React.ReactElement> {
  // Through the cached helper, so this layout and every page rendered beneath
  // it share one auth round trip instead of each paying its own across regions.
  const { user, isAuthenticated } = await getCachedAuth();

  if (!isAuthenticated || user === null) {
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

  const isOwner = isOwnerEmail(user.email);
  const isOwnerPage = pathname.startsWith("/dashboard/owner");

  // Admin pages are for owner emails only. Their data actions check this too;
  // this keeps everyone else from landing on an empty admin shell.
  if (isOwnerPage && !isOwner) {
    return <HardRedirect to="/dashboard/locations" />;
  }

  // The admin panel (and the /dashboard landing that forwards to it) must open
  // for owners even without a working Google link of their own.
  const skipGoogleChecks =
    isOwner && (isOwnerPage || pathname === "/dashboard");

  // Fetch Google account including status to verify it's actually connected
  let googleAccountStatuses: Array<{
    status: "connected" | "expired" | "disconnected";
    updatedAt: Date;
  }> = [];
  try {
    googleAccountStatuses = await db.query.googleAccounts.findMany({
      where: eq(googleAccounts.profileId, user.id),
      columns: {
        status: true,
        updatedAt: true,
      },
    });
  } catch (dbError) {
    logError("[Dashboard Layout] Google account query failed:", dbError);
    // Continue without Google account info - will redirect to onboarding
  }

  const hasConnectedAccount = hasConnectedGoogleAccount(googleAccountStatuses);
  const hasExpiredAccount = hasExpiredGoogleAccount(googleAccountStatuses);

  // STRICT MODE: Require both connected account AND completed onboarding
  // This ensures users go through the sync flow before accessing dashboard
  // Skip redirects if already on settings page to avoid infinite loop

  // Check 1: Token expired - needs to reconnect.
  // Only when no other Google account still works: one stale extra link must
  // not lock the user out of locations served by a connected account.
  // Targets under this same layout must not use redirect(): see HardRedirect.
  // The settings page reads the reason from the account status itself.
  if (
    !skipGoogleChecks &&
    hasExpiredAccount &&
    !hasConnectedAccount &&
    !isSettingsPage
  ) {
    return <HardRedirect to="/dashboard/settings" />;
  }

  // Check 2: No connected account or disconnected
  if (!skipGoogleChecks && !hasConnectedAccount && !isSettingsPage) {
    if (!profile.onboardingCompleted) {
      redirect("/onboarding");
    } else {
      // User was onboarded before but connection is now missing/disconnected
      return <HardRedirect to="/dashboard/settings" />;
    }
  }

  // Check 3: Has connected account but onboarding not completed
  // Force users to complete the onboarding/sync flow first
  if (!skipGoogleChecks && !profile.onboardingCompleted && !isSettingsPage) {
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
