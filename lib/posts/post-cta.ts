import { z } from "zod";

/** Action buttons Google accepts on STANDARD and EVENT posts (OFFER posts take none). */
export const POST_CTA_TYPES = [
  "BOOK",
  "ORDER",
  "SHOP",
  "LEARN_MORE",
  "SIGN_UP",
  "CALL",
] as const;

type PostCtaType = (typeof POST_CTA_TYPES)[number];

/** posts_tab message key for each button label. */
export const CTA_LABEL_KEYS: Record<PostCtaType, string> = {
  BOOK: "button_type_book",
  ORDER: "button_type_order",
  SHOP: "button_type_shop",
  LEARN_MORE: "button_type_learn_more",
  SIGN_UP: "button_type_sign_up",
  CALL: "button_type_call",
};

export function isPostCtaType(value: string): value is PostCtaType {
  return (POST_CTA_TYPES as readonly string[]).includes(value);
}

/** CALL dials the profile phone; every other button opens a link. */
export function ctaNeedsUrl(actionType: string): boolean {
  return isPostCtaType(actionType) && actionType !== "CALL";
}

export function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value.trim()).protocol === "https:";
  } catch {
    return false;
  }
}

/** Action-boundary schema: a known type, and an https link for every type but CALL. */
export const callToActionSchema = z
  .object({
    actionType: z.enum(POST_CTA_TYPES),
    url: z.string().trim().optional().nullable(),
  })
  .superRefine((cta, ctx) => {
    if (cta.actionType === "CALL") return;
    if (!cta.url) {
      ctx.addIssue({
        code: "custom",
        path: ["url"],
        message: "A link is required for this button",
      });
    } else if (!isHttpsUrl(cta.url)) {
      ctx.addIssue({
        code: "custom",
        path: ["url"],
        message: "The button link must start with https://",
      });
    }
  })
  .transform((cta) =>
    cta.actionType === "CALL" ? { actionType: cta.actionType } : cta,
  );
