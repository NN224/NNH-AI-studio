import { z } from "zod";

export const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;

export const newPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .regex(
    PASSWORD_COMPLEXITY_REGEX,
    "Password must contain uppercase, lowercase, and number",
  );

export const changePasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: newPasswordSchema,
});

export function checkUserHasPassword(user: {
  identities?: Array<{ provider: string }>;
  app_metadata?: { provider?: string; providers?: string[] };
}): { hasPassword: boolean; signInMethods: string[] } {
  const identities = user.identities ?? [];
  const providersFromApp =
    (user.app_metadata?.providers as string[] | undefined) ??
    (user.app_metadata?.provider ? [user.app_metadata.provider] : []);
  const providersFromIdentities = identities.map((i) => i.provider);
  const combined = Array.from(
    new Set([...providersFromIdentities, ...providersFromApp]),
  );

  const hasPassword =
    identities.length > 0
      ? identities.some((i) => i.provider === "email")
      : ((user.app_metadata?.providers as string[] | undefined)?.includes(
          "email",
        ) ?? false);

  if (combined.length === 0 && hasPassword) {
    combined.push("email");
  }

  return { hasPassword, signInMethods: combined };
}
