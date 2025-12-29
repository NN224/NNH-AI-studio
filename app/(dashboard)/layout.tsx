import { redirect } from "next/navigation";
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

  // Fetch Google account including status to verify it's actually connected
  const googleAccount = await db.query.googleAccounts.findFirst({
    where: eq(googleAccounts.profileId, user.id),
    columns: {
      id: true,
      status: true, // ensure we only count connected accounts
    },
  });

  const hasConnectedAccount = !!googleAccount && googleAccount.status === "connected";

  // STRICT MODE: Always require a connected Google Business Profile
  // No access to dashboard without an active connection
  if (!hasConnectedAccount) {
    // Determine appropriate redirect based on onboarding status
    if (!profile.onboardingCompleted) {
      redirect("/onboarding");
    } else {
      // User was onboarded before but connection is now missing/disconnected/expired
      redirect("/dashboard/settings?error=google_disconnected");
    }
  }

  // If onboarding not completed but has connected account, mark as completed
  if (!profile.onboardingCompleted) {
    await db
      .update(profiles)
      .set({ onboardingCompleted: true, updatedAt: new Date() })
      .where(eq(profiles.id, user.id));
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
