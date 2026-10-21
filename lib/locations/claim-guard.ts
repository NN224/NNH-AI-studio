/**
 * Determines whether a syncing profile can claim or update an existing location.
 *
 * A location can be claimed if:
 * 1. It has no existing owner record (new location).
 * 2. It is already owned by the same profile (same user across Google accounts).
 */
export function canClaimExistingLocation(
  existingOwnerProfileId: string | null,
  syncingProfileId: string,
): boolean {
  if (existingOwnerProfileId === null) {
    return true;
  }
  return existingOwnerProfileId === syncingProfileId;
}
