// lib/supabase/route-access.ts
// Which paths sit behind the login wall. Everything else is public: a real page
// renders, an unknown path gets the 404 page instead of a bounce to /login.

const PRIVATE_PREFIXES = ["/dashboard", "/onboarding", "/preview"];

/** True for paths that need a signed-in user (API routes are handled separately). */
export function isPrivatePath(path: string): boolean {
  return PRIVATE_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(prefix + "/"),
  );
}
