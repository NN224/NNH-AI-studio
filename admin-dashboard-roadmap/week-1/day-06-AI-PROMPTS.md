# 🎯 Day 6: AI Agent Prompts - Alert System (Email/Notifications)

**⚠️ CRITICAL:** These prompts are **100% strict**. Must be implemented **literally**.

**Source:** Based on `admin-dashboard-roadmap/week-1/day-06.md`

---

## 📋 PROMPT 1: Setup Email Service with Resend

**🚨 STRICT TASK:**

1. **Install Resend:**

```bash
pnpm add resend
```

2. **Create file:** `lib/email/send-email.ts`

**Complete exact code required:**

```typescript
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

interface SendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
}

export async function sendEmail({ to, subject, html }: SendEmailParams) {
  try {
    const { data, error } = await resend.emails.send({
      from: "NNH AI Studio <alerts@nnh.ae>",
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
    });

    if (error) {
      console.error("[sendEmail] Error:", error);
      return { success: false, error };
    }

    console.log("[sendEmail] Success:", data?.id);
    return { success: true, id: data?.id };
  } catch (error) {
    console.error("[sendEmail] Exception:", error);
    return { success: false, error };
  }
}
```

3. **Add to `.env.local`:**

```
RESEND_API_KEY=re_xxxxx
```

---

## 📋 PROMPT 2: Create Email Templates

**🚨 STRICT TASK:**

1. **Create file:** `lib/email/templates/critical-alert.ts`

**⚠️ NOTE:** Full HTML template in `day-06.md` Task 2. Must:

- Accept props: `component`, `message`, `details?`, `timestamp`
- Return HTML string with proper styling
- Include "View Dashboard" button linking to `/dashboard/admin`

2. **Create file:** `lib/email/templates/daily-summary.ts`

**⚠️ NOTE:** Full HTML template in `day-06.md` Task 2. Must:

- Accept props: `date`, `stats`, `newUsers`, `newReviews`, `alerts`
- Display system health stats, activity stats, and alerts list
- Include "View Full Dashboard" button

---

## 📋 PROMPT 3: Create Inngest Alert Functions

**🚨 STRICT TASK:**

1. **Create file:** `lib/inngest/functions/send-critical-alert.ts`

**Complete exact code required:**

```typescript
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
        to: OWNER_EMAILS,
        subject: `🚨 [CRITICAL] ${component}: ${message}`,
        html,
      });
    });

    console.log("📧 [Critical Alert] Email sent");
    return { success: true };
  },
);
```

2. **Create file:** `lib/inngest/functions/send-daily-summary.ts`

**⚠️ NOTE:** Full code in `day-06.md` Task 3. Must:

- Run daily at 8 AM: `{ cron: "0 8 * * *" }`
- Fetch last 24 hours data (health stats, new users, new reviews, alerts)
- Use `step.run()` for data fetching and email sending
- Send to `OWNER_EMAILS`

---

## 📋 PROMPT 4: Update Health Monitor to Trigger Alerts

**🚨 STRICT TASK:**

Update file: `lib/inngest/functions/monitor-system-health.ts`

**Add after create-alerts step:**

```typescript
await step.run("trigger-email-alert", async () => {
  if (
    dbHealth.status === "critical" ||
    googleHealth.status === "critical" ||
    aiHealth.status === "critical"
  ) {
    await inngest.send({
      name: "admin/alert.critical",
      data: {
        component: "System",
        message: "Critical component failure detected",
        details: { dbHealth, googleHealth, aiHealth },
      },
    });
  }
});
```

---

## 📋 PROMPT 5: Register Alert Functions

**🚨 STRICT TASK:**

Update file: `lib/inngest/functions/index.ts`

**Add:**

```typescript
import { sendCriticalAlert } from "./send-critical-alert";
import { sendDailySummary } from "./send-daily-summary";

export const functions = [
  // ... existing functions ...
  sendCriticalAlert,
  sendDailySummary,
];
```

---

## 📋 PROMPT 6: Create Alert Settings Page

**🚨 STRICT TASK:**

Create a new file exactly at: `app/(dashboard)/dashboard/admin/settings/alerts/page.tsx`

**⚠️ NOTE:** Full code in `day-06.md` Task 6. Must:

- Client Component with Switch components for alert preferences
- Display: Critical Alerts, Warning Alerts, Daily Summary toggles
- Include "Additional Recipients" section
- Include "Test Alert" button

---

## ✅ FINAL VERIFICATION CHECKLIST

- [ ] **Task 1:** Resend installed, `lib/email/send-email.ts` exists, `RESEND_API_KEY` in `.env`
- [ ] **Task 2:** Email templates exist (`critical-alert.ts`, `daily-summary.ts`)
- [ ] **Task 3:** Inngest functions exist (`send-critical-alert.ts`, `send-daily-summary.ts`)
- [ ] **Task 4:** Health monitor triggers email alerts for critical issues
- [ ] **Task 5:** Alert functions registered in `lib/inngest/functions/index.ts`
- [ ] **Task 6:** Alert settings page exists at `/dashboard/admin/settings/alerts`
- [ ] **Email sending:** Works correctly with Resend API
- [ ] **Templates:** HTML renders correctly in emails
- [ ] **Cron schedule:** Daily summary runs at 8 AM (`"0 8 * * *"`)
- [ ] **TypeScript:** No type errors

---

## 🚨 STRICT RULES

1. **DO NOT hardcode email addresses** - Use `OWNER_EMAILS` from `@/lib/config/owner`
2. **DO NOT skip step.run()** - All async operations MUST use `step.run()`
3. **DO NOT skip error handling** - Handle email sending errors gracefully
4. **DO NOT skip event trigger** - Health monitor MUST trigger `admin/alert.critical` event
5. **DO NOT skip function registration** - Must add to `functions` array

**⚠️ ANY deviation is considered an error.**

---

**🎉 Ready for Day 7 → Testing + Polish**
