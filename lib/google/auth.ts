// lib/google/auth.ts
import { google } from "googleapis";
import { logError } from "@/lib/logger";

// ✅ Scopes فقط لـ Google My Business (بدون YouTube)
const SCOPES = [
  "https://www.googleapis.com/auth/business.manage", // Google My Business فقط
  "https://www.googleapis.com/auth/userinfo.email", // ضروري لجلب الإيميل
  "https://www.googleapis.com/auth/userinfo.profile", // ضروري لجلب الاسم والصورة
];

/**
 * The URL Google sends the user back to after the Business Profile consent screen.
 * In local development it follows the origin the browser is on (localhost:5050), because
 * the nonce cookie and the session live there; otherwise it is GOOGLE_REDIRECT_URI.
 * The same value must be used to start the flow and to exchange the code.
 */
export function getGoogleRedirectUri(requestOrigin?: string | null): string {
  if (process.env.NODE_ENV === "development" && requestOrigin) {
    return `${requestOrigin.replace(/\/$/, "")}/auth/callback`;
  }
  return process.env.GOOGLE_REDIRECT_URI ?? "";
}

/**
 * Initialize and return the OAuth2 client instance
 */
export function getOAuth2Client(
  redirectUri: string = getGoogleRedirectUri(),
): InstanceType<typeof google.auth.OAuth2> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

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
 * Generate the Google OAuth2 authorization URL. `loginHint` (an email) asks
 * Google to open on that account; the user can still switch to another one.
 */
export function getAuthUrl(
  state?: string,
  redirectUri?: string,
  loginHint?: string,
): string {
  try {
    const oauth2Client = getOAuth2Client(redirectUri);

    return oauth2Client.generateAuthUrl({
      access_type: "offline", // Required to get refresh_token
      scope: SCOPES,
      // ❌ إزالة include_granted_scopes لمنع إضافة صلاحيات YouTube القديمة
      prompt: "consent", // Force consent to always get refresh_token
      state: state ?? "/onboarding?connected=1",
      ...(loginHint === undefined ? {} : { login_hint: loginHint }),
    });
  } catch (error) {
    logError("Failed to generate Auth URL:", error);
    throw new Error("Could not generate Google Auth URL", { cause: error });
  }
}

/**
 * Exchange authorization code for tokens (With Error Handling)
 */
export async function exchangeCodeForTokens(
  code: string,
  redirectUri?: string,
): Promise<{
  access_token?: string | null;
  refresh_token?: string | null;
  expiry_date?: number | null;
  scope?: string;
}> {
  try {
    const oauth2Client = getOAuth2Client(redirectUri);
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
