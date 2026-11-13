"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { escapeHtml } from "@/lib/email/layout";
import { sendEmail } from "@/lib/email/send-email";
import { checkRateLimitByKey, getClientIp } from "@/lib/rate-limit";
import { createPublicAction } from "@/lib/safe-action";

const SUPPORT_EMAIL = "support@nnh.ae";

const contactSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  subject: z.enum([
    "general",
    "support",
    "billing",
    "enterprise",
    "feedback",
    "other",
  ]),
  message: z.string().trim().min(1).max(4000),
});

/** Public contact form: emails the message to support, reply-to the sender. */
export const sendContactMessageAction = createPublicAction(
  contactSchema,
  async ({ name, email, subject, message }) => {
    const clientIp = getClientIp(
      new Request("http://internal", { headers: await headers() }),
    );
    // "auth" bucket: 5 per 15 minutes per IP, enough for a person, not a bot.
    const limit = await checkRateLimitByKey("auth", `contact:ip:${clientIp}`);
    if (!limit.success) {
      throw new Error("RATE_LIMITED");
    }

    const result = await sendEmail({
      to: SUPPORT_EMAIL,
      replyTo: email,
      subject: `[contact:${subject}] ${name}`,
      html: `
        <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 600px;">
          <p><strong>From:</strong> ${escapeHtml(name)}</p>
          <p><strong>Email:</strong> ${escapeHtml(email)}</p>
          <p><strong>Subject:</strong> ${escapeHtml(subject)}</p>
          <p style="white-space: pre-wrap;">${escapeHtml(message)}</p>
        </div>`,
    });

    if (!result.success) {
      throw new Error("CONTACT_EMAIL_FAILED");
    }

    return { sent: true };
  },
);
