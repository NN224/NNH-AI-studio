/**
 * NNH AI Studio - Email Notification Channel
 *
 * Sends notification emails via Resend
 */

import { Resend } from "resend";

// Lazy-loaded Resend client to avoid build-time initialization
let resend: Resend | null = null;

function getResendClient(): Resend | null {
  if (!process.env.RESEND_API_KEY) {
    return null;
  }
  if (!resend) {
    resend = new Resend(process.env.RESEND_API_KEY);
  }
  return resend;
}

const FROM_EMAIL = process.env.NOTIFICATION_FROM_EMAIL || "notifications@nnh.ai";
const APP_NAME = "NNH AI Studio";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://app.nnh.ai";

interface NotificationEmailInput {
  to: string;
  notification: {
    title: string;
    body: string;
    priority: "urgent" | "important" | "opportunity" | "info";
    category: string;
    actionUrl?: string;
  };
}

interface DigestEmailInput {
  to: string;
  userName?: string;
  locationName: string;
  summary: {
    urgentCount: number;
    importantCount: number;
    opportunityCount: number;
    highlights: Array<{
      title: string;
      body: string;
      actionUrl?: string;
    }>;
  };
}

/**
 * Get priority badge HTML
 */
function getPriorityBadge(priority: string): string {
  const colors: Record<string, { bg: string; text: string; label: string }> = {
    urgent: { bg: "#DC2626", text: "#FFFFFF", label: "Urgent" },
    important: { bg: "#F59E0B", text: "#000000", label: "Important" },
    opportunity: { bg: "#10B981", text: "#FFFFFF", label: "Opportunity" },
    info: { bg: "#6B7280", text: "#FFFFFF", label: "Info" },
  };

  const style = colors[priority] || colors.info;

  return `<span style="background-color: ${style.bg}; color: ${style.text}; padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: bold;">${style.label}</span>`;
}

/**
 * Send a single notification email
 */
export async function sendNotificationEmail(input: NotificationEmailInput): Promise<boolean> {
  const { to, notification } = input;

  const client = getResendClient();
  if (!client) {
    console.warn("[Email] Resend API key not configured, skipping email");
    return false;
  }

  const actionButton = notification.actionUrl
    ? `<a href="${APP_URL}${notification.actionUrl}" style="display: inline-block; background-color: #3B82F6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; margin-top: 16px;">View Details</a>`
    : "";

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background-color: #F3F4F6;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background-color: white; border-radius: 12px; padding: 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">

      <!-- Header -->
      <div style="text-align: center; margin-bottom: 24px;">
        <h1 style="margin: 0; font-size: 24px; color: #1F2937;">${APP_NAME}</h1>
      </div>

      <!-- Priority Badge -->
      <div style="margin-bottom: 16px;">
        ${getPriorityBadge(notification.priority)}
      </div>

      <!-- Title -->
      <h2 style="margin: 0 0 12px 0; font-size: 20px; color: #1F2937;">
        ${notification.title}
      </h2>

      <!-- Body -->
      <p style="margin: 0 0 16px 0; font-size: 16px; color: #4B5563; line-height: 1.6;">
        ${notification.body}
      </p>

      <!-- Action Button -->
      ${actionButton}

    </div>

    <!-- Footer -->
    <div style="text-align: center; margin-top: 24px; color: #6B7280; font-size: 12px;">
      <p>This email is from ${APP_NAME}</p>
      <p>You can manage notification settings from your <a href="${APP_URL}/dashboard/settings" style="color: #3B82F6;">Dashboard</a></p>
    </div>
  </div>
</body>
</html>
`;

  try {
    await client.emails.send({
      from: FROM_EMAIL,
      to,
      subject: `${notification.title} - ${APP_NAME}`,
      html,
    });

    return true;
  } catch (error) {
    console.error("[Email] Failed to send notification email:", error);
    return false;
  }
}

/**
 * Send daily digest email
 */
export async function sendDigestEmail(input: DigestEmailInput): Promise<boolean> {
  const { to, userName, locationName, summary } = input;

  const client = getResendClient();
  if (!client) {
    console.warn("[Email] Resend API key not configured, skipping email");
    return false;
  }

  const totalCount = summary.urgentCount + summary.importantCount + summary.opportunityCount;

  if (totalCount === 0) {
    return false; // No notifications to send
  }

  const highlightsHtml = summary.highlights
    .map(
      (h) => `
      <div style="padding: 16px; background-color: #F9FAFB; border-radius: 8px; margin-bottom: 12px;">
        <h3 style="margin: 0 0 8px 0; font-size: 16px; color: #1F2937;">${h.title}</h3>
        <p style="margin: 0; font-size: 14px; color: #4B5563;">${h.body}</p>
        ${h.actionUrl ? `<a href="${APP_URL}${h.actionUrl}" style="color: #3B82F6; font-size: 14px;">View Details →</a>` : ""}
      </div>
    `
    )
    .join("");

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background-color: #F3F4F6;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background-color: white; border-radius: 12px; padding: 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">

      <!-- Header -->
      <div style="text-align: center; margin-bottom: 24px;">
        <h1 style="margin: 0; font-size: 24px; color: #1F2937;">Daily Summary</h1>
        <p style="margin: 8px 0 0 0; color: #6B7280;">${locationName}</p>
      </div>

      <!-- Stats -->
      <div style="display: flex; justify-content: center; gap: 16px; margin-bottom: 24px; text-align: center;">
        ${summary.urgentCount > 0 ? `
        <div style="padding: 12px 20px; background-color: #FEE2E2; border-radius: 8px;">
          <div style="font-size: 24px; font-weight: bold; color: #DC2626;">${summary.urgentCount}</div>
          <div style="font-size: 12px; color: #991B1B;">Urgent</div>
        </div>
        ` : ""}
        ${summary.importantCount > 0 ? `
        <div style="padding: 12px 20px; background-color: #FEF3C7; border-radius: 8px;">
          <div style="font-size: 24px; font-weight: bold; color: #D97706;">${summary.importantCount}</div>
          <div style="font-size: 12px; color: #92400E;">Important</div>
        </div>
        ` : ""}
        ${summary.opportunityCount > 0 ? `
        <div style="padding: 12px 20px; background-color: #D1FAE5; border-radius: 8px;">
          <div style="font-size: 24px; font-weight: bold; color: #059669;">${summary.opportunityCount}</div>
          <div style="font-size: 12px; color: #065F46;">Opportunities</div>
        </div>
        ` : ""}
      </div>

      <!-- Highlights -->
      <h3 style="margin: 0 0 16px 0; font-size: 18px; color: #1F2937;">Highlights</h3>
      ${highlightsHtml}

      <!-- CTA -->
      <div style="text-align: center; margin-top: 24px;">
        <a href="${APP_URL}/dashboard" style="display: inline-block; background-color: #3B82F6; color: white; padding: 12px 32px; text-decoration: none; border-radius: 8px;">Open Dashboard</a>
      </div>

    </div>

    <!-- Footer -->
    <div style="text-align: center; margin-top: 24px; color: #6B7280; font-size: 12px;">
      <p>This is your daily summary from ${APP_NAME}</p>
      <p>You can manage digest settings from your <a href="${APP_URL}/dashboard/settings" style="color: #3B82F6;">Dashboard</a></p>
    </div>
  </div>
</body>
</html>
`;

  try {
    await client.emails.send({
      from: FROM_EMAIL,
      to,
      subject: `Daily Summary: ${totalCount} new alert${totalCount > 1 ? 's' : ''} - ${locationName}`,
      html,
    });

    return true;
  } catch (error) {
    console.error("[Email] Failed to send digest email:", error);
    return false;
  }
}

/**
 * Check if email sending is configured
 */
export function isEmailConfigured(): boolean {
  return !!process.env.RESEND_API_KEY;
}
