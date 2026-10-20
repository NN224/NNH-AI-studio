/**
 * Stale Posts Detection
 * Identifies local posts that were deleted directly on Google Business Profile.
 */

export interface FindStalePostIdsParams {
  localPosts: Array<{ id: string; googlePostId: string | null }>;
  googlePostNames: string[];
  fetchComplete: boolean;
}

/**
 * Returns IDs of local posts with a non-null googlePostId that are not present in googlePostNames.
 * Returns [] if fetchComplete is false, or if Google returned 0 posts while more than 3 local posts exist
 * (protects against an API glitch wiping a location).
 */
export function findStalePostIds({
  localPosts,
  googlePostNames,
  fetchComplete,
}: FindStalePostIdsParams): string[] {
  if (!fetchComplete) {
    return [];
  }

  // Protect against an API glitch wiping a location when Google returns zero posts
  // while more than 3 local posts exist.
  if (googlePostNames.length === 0 && localPosts.length > 3) {
    return [];
  }

  const googlePostNameSet = new Set(googlePostNames);

  return localPosts
    .filter(
      (post): post is { id: string; googlePostId: string } =>
        post.googlePostId !== null && !googlePostNameSet.has(post.googlePostId),
    )
    .map((post) => post.id);
}
