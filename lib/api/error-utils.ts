/**
 * Maps action error messages to appropriate HTTP status codes
 * @param error - The error message from the action
 * @returns HTTP status code (403 for unauthorized, 404 for not found, 500 for others)
 */
export function getStatusCodeFromError(error: string): number {
  const lowerError = error.toLowerCase();
  if (lowerError.includes("unauthorized")) return 403;
  if (lowerError.includes("not found")) return 404;
  return 500;
}
