import { escapeHtml, renderEmailLayout } from "@/lib/email/layout";

const LOGIN_URL = "https://nnh.ae/login";

interface BuiltEmail {
  subject: string;
  html: string;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function greetingFor(name: string | null): string {
  return name !== null && name.trim() !== ""
    ? `Hello ${escapeHtml(name.trim())},`
    : "Hello,";
}

export function buildPauseEmail({
  name,
  disconnectOn,
}: {
  name: string | null;
  disconnectOn: Date;
}): BuiltEmail {
  const subject = "Your NNH AI Studio sync is paused";
  const html = renderEmailLayout({
    preheader: "Sign in any time to resume. Nothing is lost.",
    title: "Your sync is paused",
    greeting: greetingFor(name),
    paragraphs: [
      "You have not signed in to NNH AI Studio for 30 days, so we paused syncing your Google Business Profile.",
      "Your reviews, posts and settings are all kept. Sign in any time and syncing resumes on its own within the hour.",
    ],
    highlight: {
      label: "Google will be disconnected on",
      value: formatDate(disconnectOn),
    },
    cta: { label: "Sign in to resume", url: LOGIN_URL },
    footnote:
      "If you no longer need NNH AI Studio you do not have to do anything. We will disconnect your Google account on the date above and revoke our access.",
  });
  return { subject, html };
}

export function buildDisconnectEmail({
  name,
}: {
  name: string | null;
}): BuiltEmail {
  const subject = "We disconnected your Google Business Profile";
  const html = renderEmailLayout({
    preheader: "Your data is kept. Reconnect any time.",
    title: "Google Business Profile disconnected",
    greeting: greetingFor(name),
    paragraphs: [
      "After 90 days without activity we disconnected your Google Business Profile from NNH AI Studio and revoked our access at Google.",
      "Your data is kept. You can reconnect any time from Settings after signing in.",
    ],
    cta: { label: "Sign in to reconnect", url: LOGIN_URL },
  });
  return { subject, html };
}

