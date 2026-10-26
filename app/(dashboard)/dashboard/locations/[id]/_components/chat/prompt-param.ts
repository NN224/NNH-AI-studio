const MAX_PROMPT_LENGTH = 1000;

/** The `?prompt=` value if it is one usable string, otherwise "". */
export function sanitizePromptParam(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  return trimmed.length > MAX_PROMPT_LENGTH ? "" : trimmed;
}
