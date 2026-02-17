/**
 * NNH AI Studio - Email Notification Channel
 *
 * Sends notification emails via Resend
 */

import { Resend } from "resend";
import { getTranslations } from "next-intl/server";
import { logError, logWarn } from "@/lib/logger";

// Lazy-loaded Resend client to avoid build-time initialization
let resend: Resend | null = null;

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey === undefined || apiKey === null || apiKey === "") {
    return null;
  }
  if (resend === null) {
    resend = new Resend(apiKey);
  }
  return resend;
}

const _fromEnv = process.env.NOTIFICATION_FROM_EMAIL;
const FROM_EMAIL =
  _fromEnv !== undefined && _fromEnv !== null && _fromEnv !== ""
    ? _fromEnv
    : "notifications@nnh.ai";
const APP_NAME = "NNH AI Studio";
const _appUrlEnv = process.env.NEXT_PUBLIC_APP_URL;
const APP_URL =
  _appUrlEnv !== undefined && _appUrlEnv !== null && _appUrlEnv !== ""
    ? _appUrlEnv
    : "https://nnh.ae";
const LOGO_URL = `${APP_URL}/nnh-logo.png`;

// Brand colors
const COLORS = {
  primary: "#FF6B00",
  primaryLight: "#FF8533",
  background: "#0A0A0A",
  card: "#18181B",
  cardBorder: "#27272A",
  text: "#FAFAFA",
  textMuted: "#A1A1AA",
  urgent: "#EF4444",
  important: "#F59E0B",
  opportunity: "#22C55E",
  info: "#6B7280",
};

interface NotificationEmailInput {
  to: string;
  locale?: "en" | "ar";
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
  locale?: "en" | "ar";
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

type TranslationFunction = (
  key: string,
  params?: Record<string, string | number>,
) => string;

/**
 * Get priority badge HTML
 */
function getPriorityBadge(priority: string, t: TranslationFunction): string {
  const badges: Record<
    string,
    { bg: string; border: string; text: string; labelKey: string; icon: string }
  > = {
    urgent: {
      bg: "#7F1D1D",
      border: "#EF4444",
      text: "#FCA5A5",
      labelKey: "priority_urgent",
      icon: "🔴",
    },
    important: {
      bg: "#78350F",
      border: "#F59E0B",
      text: "#FCD34D",
      labelKey: "priority_important",
      icon: "🟡",
    },
    opportunity: {
      bg: "#14532D",
      border: "#22C55E",
      text: "#86EFAC",
      labelKey: "priority_opportunity",
      icon: "🟢",
    },
    info: {
      bg: "#27272A",
      border: "#52525B",
      text: "#A1A1AA",
      labelKey: "priority_info",
      icon: "⚪",
    },
  };

  const style =
    badges[priority] !== undefined && badges[priority] !== null
      ? badges[priority]
      : badges.info;
  const label = t(style.labelKey);

  return `<span style="display: inline-block; background-color: ${style.bg}; border: 1px solid ${style.border}; color: ${style.text}; padding: 6px 14px; border-radius: 20px; font-size: 11px; font-weight: 600; letter-spacing: 0.5px;">${style.icon} ${label}</span>`;
}

/**
 * Get email header with logo
 */
function getEmailHeader(): string {
  return `
    <div style="text-align: center; padding: 32px 0 24px 0; border-bottom: 1px solid ${COLORS.cardBorder}; margin-bottom: 24px;">
      <img src="${LOGO_URL}" alt="${APP_NAME}" style="height: 40px; width: auto;" />
    </div>
  `;
}

/**
 * Get email footer
 */
function getEmailFooter(t: TranslationFunction): string {
  return `
    <div style="text-align: center; padding-top: 24px; border-top: 1px solid ${COLORS.cardBorder}; margin-top: 32px;">
      <p style="margin: 0 0 8px 0; color: ${COLORS.textMuted}; font-size: 12px;">
        ${t("footer_from", { appName: APP_NAME })}
      </p>
      <p style="margin: 0; font-size: 12px;">
        <a href="${APP_URL}/dashboard/settings" style="color: ${COLORS.primary}; text-decoration: none;">${t("footer_manage_settings")}</a>
        <span style="color: ${COLORS.textMuted};"> · </span>
        <a href="${APP_URL}/dashboard" style="color: ${COLORS.primary}; text-decoration: none;">${t("footer_open_dashboard")}</a>
      </p>
    </div>
  `;
}

/**
 * Send a single notification email
 */
export async function sendNotificationEmail(
  input: NotificationEmailInput,
): Promise<boolean> {
  const { to, locale = "en", notification } = input;

  const client = getResendClient();
  if (client === null) {
    logWarn("[Email] Resend API key not configured, skipping email");
    return false;
  }

  const t = await getTranslations({ locale, namespace: "email" });

  const actionUrl = notification.actionUrl;
  const actionButton =
    actionUrl !== undefined && actionUrl !== null && actionUrl !== ""
      ? `<a href="${APP_URL}${actionUrl}" style="display: inline-block; background: linear-gradient(135deg, ${COLORS.primary}, ${COLORS.primaryLight}); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; box-shadow: 0 4px 14px rgba(255, 107, 0, 0.4);">${t("button_view_details")} →</a>`
      : "";

  const isRtl = locale === "ar";
  const dir = isRtl ? "rtl" : "ltr";

  const html = `
<!DOCTYPE html>
<html lang="${locale}" dir="${dir}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background-color: ${COLORS.background}; direction: ${dir};">
  <div style="max-width: 600px; margin: 0 auto; padding: 24px;">

    <!-- Main Card -->
    <div style="background-color: ${COLORS.card}; border-radius: 16px; border: 1px solid ${COLORS.cardBorder}; overflow: hidden;">

      ${getEmailHeader()}

      <div style="padding: 0 32px 32px 32px;">
        <!-- Priority Badge -->
        <div style="margin-bottom: 20px;">
          ${getPriorityBadge(notification.priority, t)}
        </div>

        <!-- Title -->
        <h2 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 600; color: ${COLORS.text}; line-height: 1.3;">
          ${notification.title}
        </h2>

        <!-- Body -->
        <p style="margin: 0 0 24px 0; font-size: 15px; color: ${COLORS.textMuted}; line-height: 1.7;">
          ${notification.body}
        </p>

        <!-- Action Button -->
        <div style="margin-top: 8px;">
          ${actionButton}
        </div>

        ${getEmailFooter(t)}
      </div>
    </div>

    <!-- Powered by -->
    <div style="text-align: center; margin-top: 20px;">
      <p style="margin: 0; font-size: 11px; color: #52525B;">
        ${t("powered_by")} <span style="color: ${COLORS.primary}; font-weight: 600;">${APP_NAME}</span>
      </p>
    </div>
  </div>
</body>
</html>
`;

  try {
    await client.emails.send({
      from: FROM_EMAIL,
      to,
      subject: t("subject_notification", {
        title: notification.title,
        appName: APP_NAME,
      }),
      html,
    });

    return true;
  } catch (error) {
    logError("[Email] Failed to send notification email:", error);
    return false;
  }
}

/**
 * Send daily digest email
 */
export async function sendDigestEmail(
  input: DigestEmailInput,
): Promise<boolean> {
  const { to, locale = "en", locationName, summary } = input;

  const client = getResendClient();
  if (client === null) {
    logWarn("[Email] Resend API key not configured, skipping email");
    return false;
  }

  const totalCount =
    summary.urgentCount + summary.importantCount + summary.opportunityCount;

  if (totalCount === 0) {
    return false; // No notifications to send
  }

  const t = await getTranslations({ locale, namespace: "email" });
  const isRtl = locale === "ar";
  const dir = isRtl ? "rtl" : "ltr";

  const highlightsHtml = summary.highlights
    .map(
      (h) => `
      <div style="padding: 16px; background-color: ${COLORS.background}; border: 1px solid ${COLORS.cardBorder}; border-radius: 10px; margin-bottom: 12px;">
        <h3 style="margin: 0 0 8px 0; font-size: 15px; font-weight: 600; color: ${COLORS.text};">${h.title}</h3>
        <p style="margin: 0 0 8px 0; font-size: 13px; color: ${COLORS.textMuted}; line-height: 1.5;">${h.body}</p>
        ${(h.actionUrl ?? "") !== "" ? `<a href="${APP_URL}${h.actionUrl}" style="color: ${COLORS.primary}; font-size: 13px; text-decoration: none; font-weight: 500;">${t("button_view_details")} →</a>` : ""}
      </div>
    `,
    )
    .join("");

  const html = `
<!DOCTYPE html>
<html lang="${locale}" dir="${dir}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background-color: ${COLORS.background}; direction: ${dir};">
  <div style="max-width: 600px; margin: 0 auto; padding: 24px;">

    <!-- Main Card -->
    <div style="background-color: ${COLORS.card}; border-radius: 16px; border: 1px solid ${COLORS.cardBorder}; overflow: hidden;">

      ${getEmailHeader()}

      <div style="padding: 0 32px 32px 32px;">
        <!-- Title -->
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="margin: 0 0 8px 0; font-size: 24px; font-weight: 700; color: ${COLORS.text};">
            📊 ${t("daily_summary_title")}
          </h1>
          <p style="margin: 0; color: ${COLORS.textMuted}; font-size: 14px;">${locationName}</p>
        </div>

        <!-- Stats Cards -->
        <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 28px;">
          <tr>
            ${
              summary.urgentCount > 0
                ? `
            <td style="padding: 4px;">
              <div style="background: linear-gradient(135deg, #7F1D1D, #991B1B); border: 1px solid ${COLORS.urgent}; border-radius: 12px; padding: 16px; text-align: center;">
                <div style="font-size: 28px; font-weight: 700; color: #FCA5A5;">${summary.urgentCount}</div>
                <div style="font-size: 11px; font-weight: 600; color: #FECACA; text-transform: uppercase; letter-spacing: 0.5px;">${t("stat_urgent")}</div>
              </div>
            </td>
            `
                : ""
            }
            ${
              summary.importantCount > 0
                ? `
            <td style="padding: 4px;">
              <div style="background: linear-gradient(135deg, #78350F, #92400E); border: 1px solid ${COLORS.important}; border-radius: 12px; padding: 16px; text-align: center;">
                <div style="font-size: 28px; font-weight: 700; color: #FCD34D;">${summary.importantCount}</div>
                <div style="font-size: 11px; font-weight: 600; color: #FDE68A; text-transform: uppercase; letter-spacing: 0.5px;">${t("stat_important")}</div>
              </div>
            </td>
            `
                : ""
            }
            ${
              summary.opportunityCount > 0
                ? `
            <td style="padding: 4px;">
              <div style="background: linear-gradient(135deg, #14532D, #166534); border: 1px solid ${COLORS.opportunity}; border-radius: 12px; padding: 16px; text-align: center;">
                <div style="font-size: 28px; font-weight: 700; color: #86EFAC;">${summary.opportunityCount}</div>
                <div style="font-size: 11px; font-weight: 600; color: #BBF7D0; text-transform: uppercase; letter-spacing: 0.5px;">${t("stat_opportunities")}</div>
              </div>
            </td>
            `
                : ""
            }
          </tr>
        </table>

        <!-- Highlights Section -->
        <div style="margin-bottom: 24px;">
          <h3 style="margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: ${COLORS.text}; display: flex; align-items: center;">
            <span style="color: ${COLORS.primary};">✦</span>&nbsp;&nbsp;${t("highlights_title")}
          </h3>
          ${highlightsHtml}
        </div>

        <!-- CTA Button -->
        <div style="text-align: center; margin-top: 8px;">
          <a href="${APP_URL}/dashboard" style="display: inline-block; background: linear-gradient(135deg, ${COLORS.primary}, ${COLORS.primaryLight}); color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; box-shadow: 0 4px 14px rgba(255, 107, 0, 0.4);">${t("button_open_dashboard")} →</a>
        </div>

        ${getEmailFooter(t)}
      </div>
    </div>

    <!-- Powered by -->
    <div style="text-align: center; margin-top: 20px;">
      <p style="margin: 0; font-size: 11px; color: #52525B;">
        ${t("powered_by")} <span style="color: ${COLORS.primary}; font-weight: 600;">${APP_NAME}</span>
      </p>
    </div>
  </div>
</body>
</html>
`;

  const alertsText = totalCount > 1 ? t("alert_plural") : t("alert_singular");

  try {
    await client.emails.send({
      from: FROM_EMAIL,
      to,
      subject: t("subject_daily_summary", {
        count: totalCount,
        alerts: alertsText,
        locationName,
      }),
      html,
    });

    return true;
  } catch (error) {
    logError("[Email] Failed to send digest email:", error);
    return false;
  }
}

/**
 * Check if email sending is configured
 */
export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}
