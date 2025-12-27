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
    },
  });

  if (!profile) {
    redirect("/login");
  }

  const googleAccount = await db.query.googleAccounts.findFirst({
    where: eq(googleAccounts.profileId, user.id),
    columns: {
      id: true,
    },
  });

  const hasGoogleAccount = Boolean(googleAccount);

  if (!profile.onboardingCompleted) {
    if (!hasGoogleAccount) {
      redirect("/onboarding");
    }

    // Self-heal legacy users who already connected accounts
    await db
      .update(profiles)
      .set({ onboardingCompleted: true, updatedAt: new Date() })
      .where(eq(profiles.id, user.id));
  }

  // Extract user info for the client component
  const userInfo = {
    email: user.email,
    name: user.user_metadata?.full_name ?? null,
    avatarUrl: user.user_metadata?.avatar_url ?? null,
  };

  return <DashboardLayoutClient user={userInfo}>{children}</DashboardLayoutClient>;
}
