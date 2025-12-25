// lib/google/auth.ts
import { google } from "googleapis";

const SCOPES = ["https://www.googleapis.com/auth/business.manage"];

/**
 * Initialize and return the OAuth2 client instance
 */
export function getOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;

// --- أضف هذا السطر لطباعة القيمة في التيرمينال ---
  console.log("🚀 DEBUG: Using Redirect URI:", redirectUri);
  // --------------------------------------------------

  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error(
      "Missing required Google OAuth environment variables: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI"
    );
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

/**
 * Generate the Google OAuth2 authorization URL
 */
export function getAuthUrl(): string {
  const oauth2Client = getOAuth2Client();

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: "offline", // Required to get refresh_token
    scope: SCOPES,
    prompt: "consent", // Force consent to always get refresh_token
  });

  return authUrl;
}

/**
 * Exchange authorization code for tokens
 */
export async function exchangeCodeForTokens(code: string) {
  const oauth2Client = getOAuth2Client();
  const { tokens } = await oauth2Client.getToken(code);
  return tokens;
}

/**
 * Get Google user info using access token
 */
export async function getGoogleUserInfo(accessToken: string) {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({ access_token: accessToken });

  const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
  const { data } = await oauth2.userinfo.get();

  return {
    id: data.id,
    email: data.email,
    name: data.name,
    picture: data.picture,
  };
}
