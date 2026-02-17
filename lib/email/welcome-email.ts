/**
 * Welcome and Email Confirmation Templates
 * Using Resend for custom auth emails
 */

import { Resend } from "resend";
import { logger, logError, logWarn } from "@/lib/logger";

const resend = new Resend(process.env.RESEND_API_KEY);
const APP_URL =
  (process.env.NEXT_PUBLIC_APP_URL ?? "") !== ""
    ? (process.env.NEXT_PUBLIC_APP_URL ?? "")
    : "http://localhost:5050";
const FROM_EMAIL = "noreply@nnh.ae";
const APP_NAME = "NNH AI Studio";

/**
 * Send welcome email with confirmation link
 * This is a custom alternative to Supabase's default confirmation email
 */
export async function sendWelcomeEmail({
  email,
  fullName,
  confirmationUrl,
}: {
  email: string;
  fullName: string;
  confirmationUrl: string;
}): Promise<{ success: boolean; error?: unknown }> {
  if (
    process.env.RESEND_API_KEY === null ||
    process.env.RESEND_API_KEY === undefined ||
    (process.env.RESEND_API_KEY ?? "") === ""
  ) {
    logWarn("[Welcome Email] Skipping (no Resend API key)");
    return { success: false, error: "No API key" };
  }

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to ${APP_NAME}</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background-color: #0A0A0A;">
  <div style="max-width: 600px; margin: 0 auto; padding: 40px 24px;">

    <!-- Main Card -->
    <div style="background-color: #18181B; border-radius: 16px; border: 1px solid #27272A; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.4);">

      <!-- Header -->
      <div style="text-align: center; padding: 40px 32px 32px 32px; border-bottom: 1px solid #27272A; background: linear-gradient(135deg, #1A1A1D, #18181B);">
        <div style="display: inline-block; background: linear-gradient(135deg, #FF6B00, #FF8533); padding: 16px; border-radius: 16px; margin-bottom: 24px;">
          <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="20" cy="20" r="18" fill="white" opacity="0.2"/>
            <path d="M20 8L28 16L20 24L12 16L20 8Z" fill="white"/>
            <path d="M20 16L28 24L20 32L12 24L20 16Z" fill="white" opacity="0.6"/>
          </svg>
        </div>
        <h1 style="margin: 0 0 8px 0; font-size: 28px; font-weight: 700; color: #FAFAFA; letter-spacing: -0.5px;">
          Welcome to ${APP_NAME}! 🎉
        </h1>
        <p style="margin: 0; color: #A1A1AA; font-size: 15px;">
          You're one step away from transforming your business
        </p>
      </div>

      <!-- Content -->
      <div style="padding: 40px 32px;">
        <p style="margin: 0 0 24px 0; color: #FAFAFA; font-size: 16px; line-height: 1.6;">
          Hi <strong>${fullName}</strong>,
        </p>

        <p style="margin: 0 0 24px 0; color: #D4D4D8; font-size: 15px; line-height: 1.7;">
          Thank you for signing up! We're excited to help you manage your Google Business Profile with AI-powered insights.
        </p>

        <p style="margin: 0 0 32px 0; color: #D4D4D8; font-size: 15px; line-height: 1.7;">
          To get started, please confirm your email address by clicking the button below:
        </p>

        <!-- CTA Button -->
        <div style="text-align: center; margin: 32px 0;">
          <a href="${confirmationUrl}" style="display: inline-block; background: linear-gradient(135deg, #FF6B00, #FF8533); color: white; padding: 16px 40px; text-decoration: none; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 20px rgba(255, 107, 0, 0.4); transition: all 0.3s ease;">
            ✅ Confirm Email Address
          </a>
        </div>

        <!-- Alternative Link -->
        <div style="margin-top: 32px; padding: 20px; background-color: #0A0A0A; border: 1px solid #27272A; border-radius: 10px;">
          <p style="margin: 0 0 12px 0; color: #A1A1AA; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">
            Button not working?
          </p>
          <p style="margin: 0; color: #71717A; font-size: 13px; line-height: 1.6; word-break: break-all;">
            Copy and paste this link into your browser:<br>
            <a href="${confirmationUrl}" style="color: #FF6B00; text-decoration: none;">${confirmationUrl}</a>
          </p>
        </div>

        <!-- What's Next -->
        <div style="margin-top: 40px; padding-top: 32px; border-top: 1px solid #27272A;">
          <h2 style="margin: 0 0 20px 0; color: #FAFAFA; font-size: 18px; font-weight: 600;">
            What's next?
          </h2>

          <div style="display: flex; flex-direction: column; gap: 16px;">
            <div style="display: flex; align-items: start; gap: 12px;">
              <div style="flex-shrink: 0; width: 32px; height: 32px; background: linear-gradient(135deg, #3B82F6, #2563EB); border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 16px;">
                1️⃣
              </div>
              <div>
                <p style="margin: 0 0 4px 0; color: #FAFAFA; font-size: 14px; font-weight: 600;">
                  Connect your Google Business Profile
                </p>
                <p style="margin: 0; color: #A1A1AA; font-size: 13px; line-height: 1.5;">
                  One-click connection to import all your locations
                </p>
              </div>
            </div>

            <div style="display: flex; align-items: start; gap: 12px;">
              <div style="flex-shrink: 0; width: 32px; height: 32px; background: linear-gradient(135deg, #10B981, #059669); border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 16px;">
                2️⃣
              </div>
              <div>
                <p style="margin: 0 0 4px 0; color: #FAFAFA; font-size: 14px; font-weight: 600;">
                  Let AI analyze your reviews
                </p>
                <p style="margin: 0; color: #A1A1AA; font-size: 13px; line-height: 1.5;">
                  Get instant insights and smart reply suggestions
                </p>
              </div>
            </div>

            <div style="display: flex; align-items: start; gap: 12px;">
              <div style="flex-shrink: 0; width: 32px; height: 32px; background: linear-gradient(135deg, #F59E0B, #D97706); border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 16px;">
                3️⃣
              </div>
              <div>
                <p style="margin: 0 0 4px 0; color: #FAFAFA; font-size: 14px; font-weight: 600;">
                  Start optimizing your presence
                </p>
                <p style="margin: 0; color: #A1A1AA; font-size: 13px; line-height: 1.5;">
                  Track rankings, manage posts, and grow your business
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div style="padding: 24px 32px; border-top: 1px solid #27272A; background-color: #0F0F11;">
        <p style="margin: 0 0 12px 0; color: #71717A; font-size: 13px; text-align: center;">
          This email was sent by ${APP_NAME}
        </p>
        <p style="margin: 0; text-align: center; font-size: 13px;">
          <a href="${APP_URL}" style="color: #FF6B00; text-decoration: none;">Visit Dashboard</a>
          <span style="color: #3F3F46;"> · </span>
          <a href="${APP_URL}/support" style="color: #FF6B00; text-decoration: none;">Get Help</a>
        </p>
      </div>
    </div>

    <!-- Security Notice -->
    <div style="margin-top: 24px; padding: 16px; background-color: #18181B; border: 1px solid #27272A; border-radius: 12px;">
      <p style="margin: 0; color: #71717A; font-size: 12px; line-height: 1.6; text-align: center;">
        🔒 This link will expire in 24 hours for security purposes.<br>
        If you didn't create an account, you can safely ignore this email.
      </p>
    </div>
  </div>
</body>
</html>
`;

  try {
    const { data, error } = await resend.emails.send({
      from: `${APP_NAME} <${FROM_EMAIL}>`,
      to: email,
      subject: `Welcome to ${APP_NAME} - Confirm Your Email 🎉`,
      html,
    });

    if (error) {
      logError("[Welcome Email] Error:", error);
      return { success: false, error };
    }

    logger.info({
      action: "sendWelcomeEmail",
      emailId: data?.id,
      status: "success",
    });
    return { success: true };
  } catch (error) {
    logError("[Welcome Email] Exception:", error);
    return { success: false, error };
  }
}
