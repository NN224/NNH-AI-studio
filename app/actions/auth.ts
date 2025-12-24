// app/actions/auth.ts
"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache"; // <--- هام جداً للتحديث الفوري
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import {
  getAuthUrl,
  exchangeCodeForTokens,
  getGoogleUserInfo,
} from "@/lib/google/auth";

export async function signInWithGoogleAction(): Promise<never> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const authUrl = getAuthUrl();
  redirect(authUrl);
}

interface HandleGoogleCallbackResult {
  success: boolean;
  error?: string;
}

export async function handleGoogleCallbackAction(
  code: string
): Promise<HandleGoogleCallbackResult> {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "User not authenticated.",
      };
    }

    const tokens = await exchangeCodeForTokens(code);

    if (!tokens.access_token || !tokens.refresh_token) {
      return {
        success: false,
        error: "Failed to obtain tokens from Google.",
      };
    }

    const googleUser = await getGoogleUserInfo(tokens.access_token);

    if (!googleUser.id || !googleUser.email) {
      return {
        success: false,
        error: "Failed to retrieve Google user information.",
      };
    }

    const tokenExpiresAt = tokens.expiry_date
      ? new Date(tokens.expiry_date)
      : null;

    // تحديث أو إنشاء السجل في قاعدة البيانات
    const existingAccount = await db
      .select()
      .from(googleAccounts)
      .where(eq(googleAccounts.googleAccountId, googleUser.id))
      .limit(1);

    if (existingAccount.length > 0) {
      await db
        .update(googleAccounts)
        .set({
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
          tokenExpiresAt,
          googleEmail: googleUser.email,
          status: "connected",
          updatedAt: new Date(),
        })
        .where(eq(googleAccounts.googleAccountId, googleUser.id));
    } else {
      await db.insert(googleAccounts).values({
        profileId: user.id,
        googleAccountId: googleUser.id,
        googleEmail: googleUser.email,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        tokenExpiresAt,
        status: "connected",
      });
    }

    // --- السحر هنا: إجبار الصفحات على التحديث ---
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings"); 
    // ------------------------------------------

    return { success: true };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    console.error("Google callback error:", errorMessage);
    return {
      success: false,
      error: `Failed to complete Google authentication: ${errorMessage}`,
    };
  }
}

// دالة الفصل (Disconnect) التي طلبناها سابقاً
export async function disconnectGoogleAction() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated" };

  await db
    .update(googleAccounts)
    .set({ status: "disconnected" })
    .where(eq(googleAccounts.profileId, user.id));

  revalidatePath("/dashboard/settings");
  return { success: true };
}

// دالة جلب الحالة لعرضها في البطاقة
export async function getGoogleConnectionStatusAction() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { isConnected: false, status: "disconnected" };

  const account = await db.query.googleAccounts.findFirst({
    where: eq(googleAccounts.profileId, user.id),
  });

  if (!account || account.status !== 'connected') {
    return { isConnected: false, status: account?.status || 'disconnected' };
  }

  return {
    isConnected: true,
    email: account.googleEmail,
    lastSync: account.updatedAt,
    status: 'connected'
  };
}