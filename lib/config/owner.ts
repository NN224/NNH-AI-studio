// lib/config/owner.ts

/**
 * Owner/Admin email addresses that have full access to owner dashboard
 */
export const OWNER_EMAILS = [
  "admin@nnh.ae",
  "nnh.ai.studio@gmail.com",
] as const;

/**
 * Check if an email is an owner/admin
 */
export function isOwnerEmail(email: string | null | undefined): boolean {
  if (email === undefined || email === null) return false;
  if (email.trim() === "") return false;
  return OWNER_EMAILS.includes(email as (typeof OWNER_EMAILS)[number]);
}
