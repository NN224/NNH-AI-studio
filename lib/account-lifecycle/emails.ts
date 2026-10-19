function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function buildPauseEmail({
  name,
  disconnectOn,
}: {
  name: string | null;
  disconnectOn: Date;
}): { subject: string; html: string } {
  const greeting = name ? `Hello ${escapeHtml(name)},` : "Hello,";
  const formattedDate = formatDate(disconnectOn);
  const subject = "Your NNH AI Studio sync is paused";
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #111827; line-height: 1.5; max-width: 600px; margin: 0 auto; padding: 24px;">
      <p style="margin-bottom: 16px;">${greeting}</p>
      <p style="margin-bottom: 16px;">We paused syncing your Google Business Profile because you have not signed in for 30 days. Sign in any time to resume instantly, nothing is lost.</p>
      <p style="margin-bottom: 24px;">If you do not sign in by <strong>${formattedDate}</strong> we will disconnect your Google account.</p>
      <div style="margin-bottom: 24px;">
        <a href="https://nnh.ae/login" style="background-color: #2563eb; color: #ffffff; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: 500; display: inline-block;">Sign in to resume</a>
      </div>
      <p style="color: #6b7280; font-size: 14px; margin-top: 32px;">NNH AI Studio Team</p>
    </div>
  `.trim();

  return { subject, html };
}

export function buildDisconnectEmail({ name }: { name: string | null }): {
  subject: string;
  html: string;
} {
  const greeting = name ? `Hello ${escapeHtml(name)},` : "Hello,";
  const subject =
    "We disconnected your Google Business Profile from NNH AI Studio";
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #111827; line-height: 1.5; max-width: 600px; margin: 0 auto; padding: 24px;">
      <p style="margin-bottom: 16px;">${greeting}</p>
      <p style="margin-bottom: 16px;">After 90 days without activity we disconnected it and revoked our access at Google. Your data is kept.</p>
      <p style="margin-bottom: 24px;">Reconnect any time from Settings after signing in.</p>
      <div style="margin-bottom: 24px;">
        <a href="https://nnh.ae/login" style="background-color: #2563eb; color: #ffffff; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: 500; display: inline-block;">Sign in to reconnect</a>
      </div>
      <p style="color: #6b7280; font-size: 14px; margin-top: 32px;">NNH AI Studio Team</p>
    </div>
  `.trim();

  return { subject, html };
}
