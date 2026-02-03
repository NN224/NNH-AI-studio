import { Resend } from "resend";
import { logError } from '@/lib/logger/newrelic';

const resend = new Resend(process.env.RESEND_API_KEY || "re_dev_placeholder");

interface SendEmailAttachment {
  filename: string;
  content: string; // base64 or raw string accepted by Resend
}

interface SendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
  attachments?: SendEmailAttachment[];
}

export async function sendEmail({
  to,
  subject,
  html,
  attachments,
}: SendEmailParams) {
  // Skip email sending in development if no API key
  if (!process.env.RESEND_API_KEY) {
    console.warn("[sendEmail] Skipping (no API key):", { to, subject });
    return { success: true, id: "dev-skip" };
  }

  try {
    const { data, error } = await resend.emails.send({
      from: "NNH AI Studio <alerts@nnh.ae>",
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
      attachments,
    });

    if (error) {
      logError("[sendEmail] Error:", error);
      return { success: false, error };
    }

    console.warn("[sendEmail] Success:", data?.id);
    return { success: true, id: data?.id };
  } catch (error) {
    logError("[sendEmail] Exception:", error);
    return { success: false, error };
  }
}
