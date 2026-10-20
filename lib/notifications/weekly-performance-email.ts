// lib/notifications/weekly-performance-email.ts
// Pure builder for the weekly performance email

export interface PerformanceMetricsData {
  views: number;
  calls: number;
  directions: number;
  websiteClicks: number;
}

export interface BuildWeeklyPerformanceEmailInput {
  locationName: string;
  current: PerformanceMetricsData;
  previous: PerformanceMetricsData;
  topAction?: string;
  dashboardUrl: string;
  locale: "en" | "ar";
}

export interface BuildWeeklyPerformanceEmailResult {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function formatMetricChange(
  current: number,
  previous: number,
  locale: "en" | "ar",
): {
  text: string;
  isPositive: boolean;
  isNegative: boolean;
  isNeutral: boolean;
} {
  if (current === previous) {
    return {
      text: locale === "ar" ? "لا تغيير" : "No change",
      isPositive: false,
      isNegative: false,
      isNeutral: true,
    };
  }

  if (previous === 0) {
    return {
      text: "+100% ↑",
      isPositive: true,
      isNegative: false,
      isNeutral: false,
    };
  }

  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct > 0) {
    return {
      text: `+${pct}% ↑`,
      isPositive: true,
      isNegative: false,
      isNeutral: false,
    };
  } else if (pct < 0) {
    return {
      text: `${pct}% ↓`,
      isPositive: false,
      isNegative: true,
      isNeutral: false,
    };
  }

  return {
    text: locale === "ar" ? "لا تغيير" : "No change",
    isPositive: false,
    isNegative: false,
    isNeutral: true,
  };
}

export function buildWeeklyPerformanceEmail(
  input: BuildWeeklyPerformanceEmailInput,
): BuildWeeklyPerformanceEmailResult {
  const { locationName, current, previous, topAction, dashboardUrl, locale } =
    input;
  const isAr = locale === "ar";
  const dir = isAr ? "rtl" : "ltr";
  const textAlign = isAr ? "right" : "left";

  const viewsChange = formatMetricChange(current.views, previous.views, locale);
  const callsChange = formatMetricChange(current.calls, previous.calls, locale);
  const directionsChange = formatMetricChange(
    current.directions,
    previous.directions,
    locale,
  );
  const websiteClicksChange = formatMetricChange(
    current.websiteClicks,
    previous.websiteClicks,
    locale,
  );

  const subject = isAr
    ? `تقرير الأداء الأسبوعي: ${locationName}`
    : `Weekly Performance: ${locationName}`;

  const title = isAr ? "تقرير الأداء الأسبوعي" : "Weekly Performance Report";
  const subtitle = isAr
    ? `ملخص أداء ${escapeHtml(locationName)} خلال آخر 7 أيام مقارنة بالأسبوع السابق.`
    : `Performance summary for ${escapeHtml(locationName)} over the last 7 days compared to the previous week.`;

  const viewsLabel = isAr ? "المشاهدات" : "Views";
  const callsLabel = isAr ? "المكالمات" : "Calls";
  const directionsLabel = isAr ? "الاتجاهات" : "Directions";
  const websiteLabel = isAr ? "زيارات الموقع" : "Website Clicks";
  const previousWord = isAr ? "السابق" : "previous";
  const ctaLabel = isAr ? "عرض في لوحة التحكم" : "View in Dashboard";
  const topActionTitle = isAr
    ? "الإجراء الأكثر تفاعلاً"
    : "Top Customer Action";

  function renderMetricCell(
    label: string,
    curVal: number,
    prevVal: number,
    change: ReturnType<typeof formatMetricChange>,
  ): string {
    const badgeColor = change.isPositive
      ? "#16a34a"
      : change.isNegative
        ? "#dc2626"
        : "#6b7280";
    const badgeBg = change.isPositive
      ? "#f0fdf4"
      : change.isNegative
        ? "#fef2f2"
        : "#f3f4f6";

    return `
      <td width="50%" style="padding: 10px; vertical-align: top;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff; border:1px solid #e5e7eb; border-radius:10px; padding:16px;">
          <tr>
            <td style="font-family:Arial,Helvetica,sans-serif; text-align:${textAlign};">
              <div style="font-size:12px; font-weight:600; text-transform:uppercase; letter-spacing:0.5px; color:#6b7280;">
                ${label}
              </div>
              <div style="font-size:26px; font-weight:bold; color:#1a1a1a; margin:6px 0;">
                ${curVal.toLocaleString()}
              </div>
              <div>
                <span style="display:inline-block; font-size:12px; font-weight:bold; color:${badgeColor}; background:${badgeBg}; padding:2px 8px; border-radius:12px;">
                  ${change.text}
                </span>
                <span style="font-size:12px; color:#9ca3af; margin-${isAr ? "right" : "left"}:6px;">
                  (${previousWord}: ${prevVal.toLocaleString()})
                </span>
              </div>
            </td>
          </tr>
        </table>
      </td>
    `;
  }

  const topActionBlock = topAction
    ? `
      <tr>
        <td style="padding: 8px 32px 0 32px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff7ed; border:1px solid #fed7aa; border-radius:10px; padding:14px 18px;">
            <tr>
              <td style="font-family:Arial,Helvetica,sans-serif; text-align:${textAlign};">
                <div style="font-size:12px; font-weight:bold; text-transform:uppercase; letter-spacing:0.5px; color:#9a3412;">
                  ${topActionTitle}
                </div>
                <div style="font-size:17px; font-weight:bold; color:#1a1a1a; margin-top:4px;">
                  ${escapeHtml(topAction)}
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    `
    : "";

  const html = `<!DOCTYPE html>
<html lang="${locale}" dir="${dir}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0; padding:0; background:#f4f4f5; direction:${dir}; text-align:${textAlign}; font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5; direction:${dir};">
    <tr>
      <td align="center" style="padding: 32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px; background:#ffffff; border-radius:14px; overflow:hidden; box-shadow:0 1px 3px rgba(0,0,0,0.08);">
          <tr>
            <td style="height:6px; background:#ff8c00; font-size:0; line-height:0;">&nbsp;</td>
          </tr>
          <tr>
            <td style="padding: 32px 32px 12px 32px; text-align:${textAlign};">
              <h1 style="margin:0; font-size:22px; font-weight:bold; color:#1a1a1a; line-height:1.3;">
                ${title}
              </h1>
              <p style="margin:8px 0 0 0; font-size:14px; color:#4b5563; line-height:1.5;">
                ${subtitle}
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 12px 22px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  ${renderMetricCell(viewsLabel, current.views, previous.views, viewsChange)}
                  ${renderMetricCell(callsLabel, current.calls, previous.calls, callsChange)}
                </tr>
                <tr>
                  ${renderMetricCell(directionsLabel, current.directions, previous.directions, directionsChange)}
                  ${renderMetricCell(websiteLabel, current.websiteClicks, previous.websiteClicks, websiteClicksChange)}
                </tr>
              </table>
            </td>
          </tr>
          ${topActionBlock}
          <tr>
            <td align="center" style="padding: 28px 32px 36px 32px;">
              <a href="${dashboardUrl}" style="display:inline-block; background:#ff8c00; color:#1a1a1a; font-family:Arial,Helvetica,sans-serif; font-size:15px; font-weight:bold; text-decoration:none; padding:13px 28px; border-radius:8px;">
                ${ctaLabel}
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = isAr
    ? `${title}: ${locationName}\n\n` +
      `${subtitle}\n\n` +
      `- ${viewsLabel}: ${current.views} (${viewsChange.text}, ${previousWord}: ${previous.views})\n` +
      `- ${callsLabel}: ${current.calls} (${callsChange.text}, ${previousWord}: ${previous.calls})\n` +
      `- ${directionsLabel}: ${current.directions} (${directionsChange.text}, ${previousWord}: ${previous.directions})\n` +
      `- ${websiteLabel}: ${current.websiteClicks} (${websiteClicksChange.text}, ${previousWord}: ${previous.websiteClicks})\n` +
      (topAction ? `\n${topActionTitle}: ${topAction}\n` : "") +
      `\n${ctaLabel}: ${dashboardUrl}\n`
    : `${title}: ${locationName}\n\n` +
      `${subtitle}\n\n` +
      `- ${viewsLabel}: ${current.views} (${viewsChange.text}, ${previousWord}: ${previous.views})\n` +
      `- ${callsLabel}: ${current.calls} (${callsChange.text}, ${previousWord}: ${previous.calls})\n` +
      `- ${directionsLabel}: ${current.directions} (${directionsChange.text}, ${previousWord}: ${previous.directions})\n` +
      `- ${websiteLabel}: ${current.websiteClicks} (${websiteClicksChange.text}, ${previousWord}: ${previous.websiteClicks})\n` +
      (topAction ? `\n${topActionTitle}: ${topAction}\n` : "") +
      `\n${ctaLabel}: ${dashboardUrl}\n`;

  return { subject, html, text };
}
