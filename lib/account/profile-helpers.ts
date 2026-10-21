export function extractAvatarStoragePath(
  url: string | null | undefined,
): string | null {
  if (!url) return null;
  try {
    const urlObj = new URL(url);
    const marker = "/avatars/";
    const index = urlObj.pathname.indexOf(marker);
    if (index !== -1) {
      return decodeURIComponent(
        urlObj.pathname.substring(index + marker.length),
      );
    }
    return null;
  } catch {
    return null;
  }
}

export function extractFirstAndLastName(
  metadata?: Record<string, unknown> | null,
  fallbackFullName?: string | null,
): { firstName: string; lastName: string } {
  const metaFirst =
    typeof metadata?.first_name === "string"
      ? metadata.first_name.trim()
      : typeof metadata?.firstName === "string"
        ? metadata.firstName.trim()
        : "";

  const metaLast =
    typeof metadata?.last_name === "string"
      ? metadata.last_name.trim()
      : typeof metadata?.lastName === "string"
        ? metadata.lastName.trim()
        : "";

  if (metaFirst || metaLast) {
    return { firstName: metaFirst, lastName: metaLast };
  }

  const full = (fallbackFullName ?? "").trim();
  if (!full) {
    return { firstName: "", lastName: "" };
  }

  const firstSpaceIndex = full.indexOf(" ");
  if (firstSpaceIndex === -1) {
    return { firstName: full, lastName: "" };
  }

  return {
    firstName: full.substring(0, firstSpaceIndex).trim(),
    lastName: full.substring(firstSpaceIndex + 1).trim(),
  };
}
