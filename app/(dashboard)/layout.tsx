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

  if (!profile.onboardingCompleted) {
    // If no connected account, send user to onboarding
    if (!hasConnectedAccount) {
      redirect("/onboarding");
    }

    // Self-heal only when a CONNECTED account exists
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
