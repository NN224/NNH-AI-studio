// lib/google/auth.ts
import { google } from "googleapis";
import { logError } from "@/lib/logger";
import { sanitizeInternalPath } from "@/lib/auth/redirect-utils";

// ✅ Scopes فقط لـ Google My Business (بدون YouTube)
const SCOPES = [
  "https://www.googleapis.com/auth/business.manage", // Google My Business فقط
  "https://www.googleapis.com/auth/userinfo.email", // ضروري لجلب الإيميل
  "https://www.googleapis.com/auth/userinfo.profile", // ضروري لجلب الاسم والصورة
];

/**
 * Initialize and return the OAuth2 client instance
 */
export function getOAuth2Client(): InstanceType<typeof google.auth.OAuth2> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;

  if (
    (clientId ?? "") === "" ||
    (clientSecret ?? "") === "" ||
    (redirectUri ?? "") === ""
  ) {
    throw new Error(
      "Missing required Google OAuth environment variables: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI",
    );
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

/**
 * Generate the Google OAuth2 authorization URL
 */
export function getAuthUrl(nextPath?: string): string {
  try {
    const oauth2Client = getOAuth2Client();
    const safeNextPath = sanitizeInternalPath(
      nextPath,
      "/onboarding?connected=1",
    );

    return oauth2Client.generateAuthUrl({
      access_type: "offline", // Required to get refresh_token
      scope: SCOPES,
      // ❌ إزالة include_granted_scopes لمنع إضافة صلاحيات YouTube القديمة
      prompt: "consent", // Force consent to always get refresh_token
      state: safeNextPath,
    });
  } catch (error) {
    logError("Failed to generate Auth URL:", error);
    throw new Error("Could not generate Google Auth URL", { cause: error });
  }
}

/**
 * Exchange authorization code for tokens (With Error Handling)
 */
export async function exchangeCodeForTokens(code: string): Promise<{
  access_token?: string | null;
  refresh_token?: string | null;
  expiry_date?: number | null;
  scope?: string;
}> {
  try {
    const oauth2Client = getOAuth2Client();
    const { tokens } = await oauth2Client.getToken(code);
    return tokens;
  } catch (error) {
    logError("Failed to exchange code for tokens:", error);
    throw new Error(
      "Failed to authenticate with Google. The code might be invalid or expired.",
      { cause: error },
    );
  }
}

/**
 * Get Google user info using access token (With Error Handling)
 */
export async function getGoogleUserInfo(accessToken: string): Promise<{
  id?: string | null;
  email?: string | null;
  name?: string | null;
  picture?: string | null;
}> {
  try {
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials({ access_token: accessToken });

    // هذه الدالة كانت تفشل سابقاً لأن التوكن لا يملك صلاحية قراءة البروفايل
    const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
    const { data } = await oauth2.userinfo.get();

    return {
      id: data.id,
      email: data.email,
      name: data.name,
      picture: data.picture,
    };
  } catch (error) {
    logError("Failed to fetch Google user info:", error);
    throw new Error("Failed to retrieve user profile from Google.", {
      cause: error,
    });
  }
}
