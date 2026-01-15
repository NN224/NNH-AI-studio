import { inngest } from "@/lib/inngest/client";
import { sendEmail } from "@/lib/email/send-email";
import { criticalAlertEmail } from "@/lib/email/templates/critical-alert";
import { OWNER_EMAILS } from "@/lib/config/owner";

export const sendCriticalAlert = inngest.createFunction(
  {
    id: "send-critical-alert",
    name: "Send Critical Alert Email",
  },
  { event: "admin/alert.critical" },
  async ({ event, step }) => {
    const { component, message, details } = event.data;

    await step.run("send-email", async () => {
      const html = criticalAlertEmail({
        component,
        message,
        details,
        timestamp: new Date(),
      });

      await sendEmail({
        to: [...OWNER_EMAILS],
        subject: `🚨 [CRITICAL] ${component}: ${message}`,
        html,
      });
    });

    console.warn("📧 [Critical Alert] Email sent");
    return { success: true };
  },
);
