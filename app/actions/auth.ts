// app/actions/auth.ts
"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import {
  getAuthUrl,
  exchangeCodeForTokens,
  getGoogleUserInfo,
} from "@/lib/google/auth";

// ===================================
// Email/Password Authentication
// ===================================

export interface AuthActionResult {
  success: boolean;
  error?: string;
}

// Login with email/password
export async function loginAction(
  email: string,
  password: string
): Promise<AuthActionResult> {
  const supabase = createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

// Sign up with email/password
export async function signupAction(
  email: string,
  password: string,
  fullName: string
): Promise<AuthActionResult> {
  const supabase = createClient();

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
    },
  });

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  return {
    success: true,
  };
}

// Sign out
export async function signOutAction(): Promise<void> {
  const supabase = createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}

// ===================================
// Google Business Profile OAuth
// ===================================

// 1. بدء عملية الدخول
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

// 2. استقبال الرد من جوجل وحفظ التوكن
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
        error: "User not authenticated. Please log in first.",
      };
    }

    // تبادل الكود بالتوكن
    const tokens = await exchangeCodeForTokens(code);
    if (!tokens.access_token || !tokens.refresh_token) {
      return { success: false, error: "Failed to obtain tokens from Google." };
    }

    // جلب معلومات المستخدم من جوجل
    const googleUser = await getGoogleUserInfo(tokens.access_token);
    if (!googleUser.id || !googleUser.email) {
      return { success: false, error: "Failed to retrieve Google user information." };
    }

    const tokenExpiresAt = tokens.expiry_date
      ? new Date(tokens.expiry_date)
      : null;

    // حفظ أو تحديث البيانات في قاعدة البيانات
    const existingAccount = await db
      .select()
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id)) // البحث عن طريق profileId لضمان عدم تكرار الحساب لنفس المستخدم
      .limit(1);

    if (existingAccount.length > 0) {
      await db
        .update(googleAccounts)
        .set({
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
          tokenExpiresAt,
          googleEmail: googleUser.email,
          googleAccountId: googleUser.id,
          status: "connected",
          updatedAt: new Date(),
        })
        .where(eq(googleAccounts.profileId, user.id));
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

    // تحديث كل الصفحات ذات العلاقة
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings");

    return { success: true };
  } catch (error) {
    console.error("Google callback error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

// 3. دالة التحقق من حالة الاتصال (كانت مفقودة وهي سبب المشكلة!)
export async function getGoogleConnectionStatusAction() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { isConnected: false, status: "disconnected" };

  const account = await db
    .select()
    .from(googleAccounts)
    .where(eq(googleAccounts.profileId, user.id))
    .limit(1);

  const data = account[0];

  if (!data || data.status !== 'connected') {
    return { 
      isConnected: false, 
      status: data?.status || 'disconnected',
      email: null 
    };
  }

  return {
    isConnected: true,
    email: data.googleEmail,
    lastSync: data.updatedAt,
    status: 'connected'
  };
}

// 4. دالة فصل الحساب
export async function disconnectGoogleAction() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated" };

  // نقوم بتحديث الحالة فقط ولا نحذف السجل بالكامل للاحتفاظ بالتاريخ
  await db
    .update(googleAccounts)
    .set({ status: "disconnected" })
    .where(eq(googleAccounts.profileId, user.id));

  revalidatePath("/dashboard/settings");
  return { success: true };
}