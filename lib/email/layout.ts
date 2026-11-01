// lib/email/layout.ts
// Shared branded layout for transactional emails.
//
// Table-based with inline styles only: Gmail, Outlook and Apple Mail ignore
// <style> blocks and flexbox unevenly. The logo is the public PNG because SVG
// is blocked by most mail clients. Button text is dark on brand orange: white
// on #ff8c00 is below WCAG contrast.

const BRAND_ORANGE = "#ff8c00";
const BRAND_DARK = "#1a1a1a";
const TEXT = "#1f2937";
const MUTED = "#6b7280";
const PAGE_BG = "#f4f4f5";
import { INSTAGRAM_URL, LINKEDIN_URL } from "@/lib/constants";

const LOGO_URL = "https://nnh.ae/nnh-logo.png";
const SITE_URL = "https://nnh.ae";

interface EmailCallToAction {
  label: string;
  url: string;
}

interface EmailHighlight {
  label: string;
  value: string;
}

interface EmailLayoutInput {
  /** Hidden inbox preview line shown next to the subject. */
  preheader: string;
  title: string;
  greeting: string;
  /** Paragraphs of trusted copy; escape any user data before passing it. */
  paragraphs: string[];
  highlight?: EmailHighlight;
  cta: EmailCallToAction;
  footnote?: string;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function renderHighlight(highlight: EmailHighlight | undefined): string {
  if (highlight === undefined) return "";
  return `
          <tr><td style="padding:8px 40px 0 40px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;">
              <tr><td style="padding:14px 18px;font-family:Arial,Helvetica,sans-serif;">
                <div style="font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:#9a3412;">${highlight.label}</div>
                <div style="font-size:18px;font-weight:bold;color:${BRAND_DARK};padding-top:4px;">${highlight.value}</div>
              </td></tr>
            </table>
          </td></tr>`;
}

function renderButton(cta: EmailCallToAction): string {
  return `
          <tr><td align="center" style="padding:28px 40px 8px 40px;">
            <a href="${cta.url}" style="display:inline-block;background:${BRAND_ORANGE};color:${BRAND_DARK};font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;text-decoration:none;padding:14px 32px;border-radius:10px;">${cta.label}</a>
          </td></tr>`;
}

export function renderEmailLayout(input: EmailLayoutInput): string {
  const paragraphs = input.paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:${TEXT};">${p}</p>`,
    )
    .join("");
  const footnote =
    input.footnote === undefined
      ? ""
      : `<p style="margin:16px 0 0 0;font-size:13px;line-height:1.5;color:${MUTED};">${input.footnote}</p>`;

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${input.title}</title></head>
<body style="margin:0;padding:0;background:${PAGE_BG};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${input.preheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAGE_BG};">
    <tr><td align="center" style="padding:32px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.08);">
        <tr><td style="height:6px;background:${BRAND_ORANGE};font-size:0;line-height:0;">&nbsp;</td></tr>
        <tr><td align="center" style="padding:32px 40px 8px 40px;">
          <img src="${LOGO_URL}" width="72" height="72" alt="NNH AI Studio" style="display:block;border:0;width:72px;height:72px;">
        </td></tr>
        <tr><td align="center" style="padding:8px 40px 20px 40px;font-family:Arial,Helvetica,sans-serif;">
          <h1 style="margin:0;font-size:22px;line-height:1.3;color:${BRAND_DARK};">${input.title}</h1>
        </td></tr>
        <tr><td style="padding:0 40px;font-family:Arial,Helvetica,sans-serif;">
          <p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:${TEXT};">${input.greeting}</p>
          ${paragraphs}
        </td></tr>${renderHighlight(input.highlight)}${renderButton(input.cta)}
        <tr><td style="padding:8px 40px 32px 40px;font-family:Arial,Helvetica,sans-serif;">${footnote}</td></tr>
      </table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
        <tr><td align="center" style="padding:20px 16px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:${MUTED};">
          You are receiving this because you have an NNH AI Studio account.<br>
          <a href="${SITE_URL}" style="color:${MUTED};">nnh.ae</a> &nbsp;·&nbsp; <a href="${SITE_URL}/privacy" style="color:${MUTED};">Privacy</a> &nbsp;·&nbsp; <a href="${LINKEDIN_URL}" style="color:${MUTED};">LinkedIn</a> &nbsp;·&nbsp; <a href="${INSTAGRAM_URL}" style="color:${MUTED};">Instagram</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}
