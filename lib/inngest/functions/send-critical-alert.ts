import { inngest } from "@/lib/inngest/client";
import { sendEmail } from "@/lib/email/send-email";
import { criticalAlertEmail } from "@/lib/email/templates/critical-alert";
import { OWNER_EMAILS } from "@/lib/config/owner";

export const sendCriticalAlert = inngest.createFunction(
  {
    id: "send-critical-alert",
    name: "Send Critical Alert Email",
  },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  { event: "admin/alert.critical" } as any,
  async ({ event, step }) => {
    const { component, message, details } = event.data as {
      component: string;
      message: string;
      details?: unknown;
    };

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

    console.log("📧 [Critical Alert] Email sent");
    return { success: true };
  },
);
