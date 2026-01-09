# 📅 Day 6: Alert System (Email/Notifications)

**التاريخ:** أسبوع 1 - يوم 6  
**المدة المتوقعة:** 6-8 ساعات  
**الأولوية:** 🟡 High

---

## 🎯 الأهداف

بنهاية هذا اليوم، راح يكون عندك:

- ✅ Email alerts للمشاكل الحرجة
- ✅ Daily system summary emails
- ✅ Webhook notifications (optional)
- ✅ Alert preferences configuration
- ✅ **تصلك تنبيهات بدون ما تفتح Dashboard**

---

## 📋 المهام التفصيلية

### ✅ Task 1: Email Service Setup (1.5 ساعة)

**الملف:** `lib/email/send-email.ts`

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

**Install Resend:**

```bash
pnpm add resend
```

**Add to `.env`:**

```
RESEND_API_KEY=re_xxxxx
```

---

### ✅ Task 2: Alert Email Templates (1.5 ساعة)

**الملف:** `lib/email/templates/critical-alert.ts`

```typescript
interface CriticalAlertEmailProps {
  component: string;
  message: string;
  details?: any;
  timestamp: Date;
}

export function criticalAlertEmail({
  component,
  message,
  details,
  timestamp,
}: CriticalAlertEmailProps): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #ef4444; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; }
    .footer { background: #f3f4f6; padding: 15px; text-align: center; font-size: 12px; color: #6b7280; }
    .badge { display: inline-block; padding: 4px 12px; background: #fecaca; color: #991b1b; border-radius: 4px; font-size: 12px; font-weight: bold; }
    .details { background: white; padding: 15px; border-radius: 4px; margin-top: 15px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0;">🚨 Critical Alert</h1>
      <p style="margin: 5px 0 0 0; opacity: 0.9;">NNH AI Studio - System Alert</p>
    </div>
    
    <div class="content">
      <p><span class="badge">CRITICAL</span></p>
      <h2 style="margin-top: 15px;">${component}</h2>
      <p style="font-size: 16px;"><strong>${message}</strong></p>
      
      ${
        details
          ? `
      <div class="details">
        <h3 style="margin-top: 0;">Details:</h3>
        <pre style="background: #f9fafb; padding: 10px; border-radius: 4px; overflow-x: auto;">${JSON.stringify(details, null, 2)}</pre>
      </div>
      `
          : ""
      }
      
      <p style="margin-top: 20px; font-size: 14px; color: #6b7280;">
        <strong>Time:</strong> ${timestamp.toLocaleString("ar-AE")}
      </p>
      
      <p style="margin-top: 20px;">
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/admin" 
           style="display: inline-block; background: #ef4444; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
          View Dashboard
        </a>
      </p>
    </div>
    
    <div class="footer">
      <p>NNH AI Studio - Mission Control</p>
      <p>This is an automated alert. Do not reply to this email.</p>
    </div>
  </div>
</body>
</html>
  `;
}
```

**الملف:** `lib/email/templates/daily-summary.ts`

```typescript
interface DailySummaryEmailProps {
  date: Date;
  stats: {
    totalChecks: number;
    healthyChecks: number;
    warningChecks: number;
    criticalChecks: number;
    avgResponseTime: number;
  };
  newUsers: number;
  newReviews: number;
  alerts: Array<{
    component: string;
    message: string;
    severity: string;
  }>;
}

export function dailySummaryEmail({
  date,
  stats,
  newUsers,
  newReviews,
  alerts,
}: DailySummaryEmailProps): string {
  const uptime = ((stats.healthyChecks / stats.totalChecks) * 100).toFixed(1);
  const statusEmoji =
    stats.criticalChecks > 0 ? "🔴" : stats.warningChecks > 0 ? "🟡" : "✅";

  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; }
    .stat-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin: 20px 0; }
    .stat-card { background: white; padding: 15px; border-radius: 8px; text-align: center; }
    .stat-value { font-size: 32px; font-weight: bold; color: #667eea; margin: 10px 0; }
    .stat-label { font-size: 14px; color: #6b7280; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0;">${statusEmoji} Daily System Report</h1>
      <p style="margin: 5px 0 0 0; opacity: 0.9;">${date.toLocaleDateString("ar-AE")}</p>
    </div>
    
    <div class="content">
      <h2>System Health</h2>
      <div class="stat-grid">
        <div class="stat-card">
          <div class="stat-label">Uptime</div>
          <div class="stat-value">${uptime}%</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Avg Response</div>
          <div class="stat-value">${Math.round(stats.avgResponseTime)}ms</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Healthy Checks</div>
          <div class="stat-value" style="color: #10b981;">${stats.healthyChecks}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Issues</div>
          <div class="stat-value" style="color: #ef4444;">${stats.criticalChecks + stats.warningChecks}</div>
        </div>
      </div>
      
      <h2>Activity</h2>
      <div class="stat-grid">
        <div class="stat-card">
          <div class="stat-label">New Users</div>
          <div class="stat-value">${newUsers}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">New Reviews</div>
          <div class="stat-value">${newReviews}</div>
        </div>
      </div>
      
      ${
        alerts.length > 0
          ? `
      <h2 style="color: #ef4444;">⚠️ Alerts (${alerts.length})</h2>
      <div style="background: white; padding: 15px; border-radius: 8px;">
        ${alerts
          .map(
            (alert) => `
          <div style="padding: 10px; border-bottom: 1px solid #e5e7eb;">
            <strong>${alert.component}:</strong> ${alert.message}
          </div>
        `,
          )
          .join("")}
      </div>
      `
          : '<p style="color: #10b981;">✅ No alerts today!</p>'
      }
      
      <p style="margin-top: 30px; text-align: center;">
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/admin" 
           style="display: inline-block; background: #667eea; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
          View Full Dashboard
        </a>
      </p>
    </div>
  </div>
</body>
</html>
  `;
}
```

---

### ✅ Task 3: Inngest Alert Functions (2 ساعات)

**الملف:** `lib/inngest/functions/send-critical-alert.ts`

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

**الملف:** `lib/inngest/functions/send-daily-summary.ts`

```typescript
import { inngest } from "@/lib/inngest/client";
import { sendEmail } from "@/lib/email/send-email";
import { dailySummaryEmail } from "@/lib/email/templates/daily-summary";
import { OWNER_EMAILS } from "@/lib/config/owner";
import { db } from "@/lib/db";
import {
  systemHealthLogs,
  systemAlerts,
  profiles,
  reviews,
} from "@/lib/db/schema";
import { gte, and, isNull, sql } from "drizzle-orm";

export const sendDailySummary = inngest.createFunction(
  {
    id: "send-daily-summary",
    name: "Send Daily Summary Email",
  },
  { cron: "0 8 * * *" }, // Daily at 8 AM
  async ({ step }) => {
    // Get last 24 hours data
    const yesterday = new Date();
    yesterday.setHours(yesterday.getHours() - 24);

    const stats = await step.run("get-stats", async () => {
      // Health checks stats
      const healthLogs = await db
        .select()
        .from(systemHealthLogs)
        .where(gte(systemHealthLogs.checkedAt, yesterday));

      const totalChecks = healthLogs.length;
      const healthyChecks = healthLogs.filter(
        (l) => l.status === "healthy",
      ).length;
      const warningChecks = healthLogs.filter(
        (l) => l.status === "warning",
      ).length;
      const criticalChecks = healthLogs.filter(
        (l) => l.status === "critical",
      ).length;

      const avgResponseTime =
        healthLogs.reduce((sum, l) => sum + (l.responseTime || 0), 0) /
        totalChecks;

      // New users
      const newUsersResult = await db
        .select({ count: sql<number>`COUNT(*)` })
        .from(profiles)
        .where(gte(profiles.createdAt, yesterday));
      const newUsers = Number(newUsersResult[0]?.count || 0);

      // New reviews
      const newReviewsResult = await db
        .select({ count: sql<number>`COUNT(*)` })
        .from(reviews)
        .where(gte(reviews.createdAt, yesterday));
      const newReviews = Number(newReviewsResult[0]?.count || 0);

      // Unresolved alerts
      const alerts = await db
        .select()
        .from(systemAlerts)
        .where(
          and(
            isNull(systemAlerts.resolved),
            gte(systemAlerts.createdAt, yesterday),
          ),
        );

      return {
        healthStats: {
          totalChecks,
          healthyChecks,
          warningChecks,
          criticalChecks,
          avgResponseTime,
        },
        newUsers,
        newReviews,
        alerts: alerts.map((a) => ({
          component: a.component,
          message: a.message,
          severity: a.severity,
        })),
      };
    });

    await step.run("send-email", async () => {
      const html = dailySummaryEmail({
        date: new Date(),
        stats: stats.healthStats,
        newUsers: stats.newUsers,
        newReviews: stats.newReviews,
        alerts: stats.alerts,
      });

      await sendEmail({
        to: OWNER_EMAILS,
        subject: `📊 NNH Daily Report - ${new Date().toLocaleDateString("ar-AE")}`,
        html,
      });
    });

    console.log("📧 [Daily Summary] Email sent");
    return { success: true };
  },
);
```

---

### ✅ Task 4: Update Health Monitor to Trigger Alerts (1 ساعة)

**تحديث:** `lib/inngest/functions/monitor-system-health.ts`

```typescript
// ... existing code ...

// في نهاية الـ function، بعد create-alerts step:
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

### ✅ Task 5: Register New Functions (0.5 ساعة)

**الملف:** `lib/inngest/functions/index.ts`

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

### ✅ Task 6: Alert Preferences Page (1.5 ساعة)

**الملف:** `app/(dashboard)/dashboard/admin/settings/alerts/page.tsx`

```typescript
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Bell, Mail } from "lucide-react";

export default function AlertSettingsPage() {
  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Alert Settings</h1>
        <p className="text-muted-foreground">Configure how you receive alerts</p>
      </div>

      {/* Email Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Email Notifications
          </CardTitle>
          <CardDescription>
            Receive email alerts for system events
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Critical Alerts</Label>
              <p className="text-sm text-muted-foreground">
                Immediate email for critical failures
              </p>
            </div>
            <Switch defaultChecked />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Warning Alerts</Label>
              <p className="text-sm text-muted-foreground">
                Email for warnings and degraded performance
              </p>
            </div>
            <Switch defaultChecked />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Daily Summary</Label>
              <p className="text-sm text-muted-foreground">
                Receive daily summary at 8 AM
              </p>
            </div>
            <Switch defaultChecked />
          </div>
        </CardContent>
      </Card>

      {/* Additional Recipients */}
      <Card>
        <CardHeader>
          <CardTitle>Additional Recipients</CardTitle>
          <CardDescription>
            Add more email addresses to receive alerts
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Email Addresses</Label>
            <Input placeholder="email@example.com" />
          </div>
          <Button>Add Recipient</Button>
        </CardContent>
      </Card>

      {/* Test Alert */}
      <Card>
        <CardHeader>
          <CardTitle>Test Alerts</CardTitle>
          <CardDescription>
            Send a test email to verify your settings
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline">
            <Bell className="h-4 w-4 mr-2" />
            Send Test Alert
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
```

---

## ✅ Checklist:

- [ ] **Resend API:** Configured وشغّال
- [ ] **Email templates:** Critical alert + Daily summary موجودة
- [ ] **Inngest functions:** sendCriticalAlert + sendDailySummary مُسجّلة
- [ ] **Auto-trigger:** Health monitor يُرسل emails تلقائياً
- [ ] **Daily summary:** يُرسل كل يوم الساعة 8 صباحاً
- [ ] **Alert settings:** صفحة `/admin/settings/alerts` موجودة

---

## 🎯 النتيجة المتوقعة

```
✅ Alert System:
   - Critical alerts via email (instant)
   - Daily summary emails (8 AM)
   - Customizable alert preferences
   - Test alert functionality
   - **تصلك تنبيهات بدون ما تفتح Dashboard**
```

**🎉 Day 6 Complete! الآن راح تصلك emails تلقائياً! جاهز لـ Day 7 → Testing + Polish**
