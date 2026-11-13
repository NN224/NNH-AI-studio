import { Resend } from "resend";
import { logError, logInfo, logWarn } from "@/lib/logger";

const resend = new Resend(
  (process.env.RESEND_API_KEY ?? "") !== ""
    ? (process.env.RESEND_API_KEY ?? "")
    : "re_dev_placeholder",
);

interface SendEmailAttachment {
  filename: string;
  content: string; // base64 or raw string accepted by Resend
}

interface SendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
  attachments?: SendEmailAttachment[];
  /** Address a reply goes to (the sender of a contact form message). */
  replyTo?: string;
}

export async function sendEmail({
  to,
  subject,
  html,
  attachments,
  replyTo,
}: SendEmailParams): Promise<{
  success: boolean;
  id?: string;
  error?: unknown;
}> {
  // Skip email sending in development if no API key
  if (
    process.env.RESEND_API_KEY === null ||
    process.env.RESEND_API_KEY === undefined ||
    (process.env.RESEND_API_KEY ?? "") === ""
  ) {
    logWarn("[sendEmail] Skipping (no API key)", { to, subject });
    return { success: true, id: "dev-skip" };
  }

  try {
    const { data, error } = await resend.emails.send({
      from: "NNH AI Studio <alerts@nnh.ae>",
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
      attachments,
      replyTo,
    });

    if (error) {
      logError("[sendEmail] Error:", error);
      return { success: false, error };
    }

    logInfo("[sendEmail] Success", { id: data?.id });
    return { success: true, id: data?.id };
  } catch (error) {
    logError("[sendEmail] Exception:", error);
    return { success: false, error };
  }
}
