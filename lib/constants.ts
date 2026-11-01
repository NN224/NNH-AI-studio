// lib/constants.ts
/**
 * Shared Constants
 *
 * Centralized configuration values used across the application.
 * Keep related constants grouped together.
 */

// ============================================================================
// Storage Configuration
// ============================================================================

/**
 * `cacheControl` sent with every Supabase Storage upload — how long browsers
 * and CDNs may reuse an object before re-fetching it.
 *
 * Every re-fetch is Supabase egress, and an exhausted egress quota is what took
 * this project offline. Object paths are keyed by location and media id and are
 * replaced via upsert rather than mutated in place, so a long TTL is safe.
 *
 * Lives here rather than in lib/supabase/media-storage.ts because client
 * components need it too, and that module pulls in the service-role client.
 */
export const STORAGE_CACHE_CONTROL_SECONDS = String(60 * 60 * 24 * 365); // سنة

// ============================================================================
// Company Profiles
// ============================================================================

/** The company's social pages: footer, contact, about, emails and Organization `sameAs`. */
export const LINKEDIN_URL = "https://www.linkedin.com/company/nnh-ai-studio/";
export const INSTAGRAM_URL = "https://www.instagram.com/nnhaistudio/";
