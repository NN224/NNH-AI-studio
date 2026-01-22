import { getUserMonthlyCost } from "./track-usage";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

// Alert thresholds (USD)
const ALERT_THRESHOLDS = {
  free: 0, // Should never happen
  starter: 10,
  pro: 50,
  agency: 200,
};

// Email templates (simplified - in production use proper email service)
const ALERT_EMAIL_TEMPLATE = `
Subject: ⚠️ High AI Usage Alert - NNH AI Studio

Hi \${name},

This is an alert that your AI usage for this month has reached \${cost} (80% of your \${threshold} limit).

Current usage:
- Cost this month: \${cost}
- Monthly limit: \${threshold}
- Usage percentage: \${percentage}%

To avoid service interruption, you can:
1. Monitor your usage in the dashboard
2. Upgrade your plan for higher limits
3. Contact support for questions

Best regards,
NNH AI Studio Team
`;

export async function checkCostAlert(userId: string) {
  try {
    // Get user's plan and email
    const user = await db.query.profiles.findFirst({
      where: eq(profiles.id, userId),
      columns: {
        subscriptionTier: true,
        email: true,
        fullName: true,
      },
    });

    if (!user) return;

    const planId = user.subscriptionTier || "free";
    const threshold =
      ALERT_THRESHOLDS[planId as keyof typeof ALERT_THRESHOLDS] || 10;

    // Skip if threshold is 0 (free tier shouldn't have AI access)
    if (threshold === 0) return;

    const monthlyCost = await getUserMonthlyCost(userId);

    // Check if usage is at 80% of threshold
    if (monthlyCost >= threshold * 0.8) {
      const percentage = Math.round((monthlyCost / threshold) * 100);

      // Log alert (in production, send email)
      console.warn(
        `[COST ALERT] User ${userId} (${user.email}) - Usage: $${monthlyCost}/${threshold} (${percentage}%)`,
      );

      // TODO: Send actual email
      // await sendEmail({
      //   to: user.email,
      //   subject: `⚠️ High AI Usage Alert - ${percentage}% of limit used`,
      //   template: 'high-usage-alert',
      //   data: {
      //     name: user.fullName || 'User',
      //     cost: monthlyCost.toFixed(2),
      //     threshold,
      //     percentage,
      //   },
      // });

      return {
        alerted: true,
        cost: monthlyCost,
        threshold,
        percentage,
      };
    }

    return { alerted: false };
  } catch (error) {
    console.error("[COST ALERT] Error checking cost alert:", error);
    return { alerted: false, error };
  }
}

// Check if user can make more AI requests based on usage
export async function checkAILimit(
  userId: string,
): Promise<{ canUse: boolean; reason?: string }> {
  try {
    const user = await db.query.profiles.findFirst({
      where: eq(profiles.id, userId),
      columns: { subscriptionTier: true },
    });

    if (!user) return { canUse: false, reason: "User not found" };

    const planId = user.subscriptionTier || "free";
    const threshold =
      ALERT_THRESHOLDS[planId as keyof typeof ALERT_THRESHOLDS] || 10;

    // Free tier has no AI access
    if (threshold === 0) {
      return {
        canUse: false,
        reason: "AI features not available on Free tier",
      };
    }

    const monthlyCost = await getUserMonthlyCost(userId);

    // Hard limit at 100% of threshold
    if (monthlyCost >= threshold) {
      return {
        canUse: false,
        reason: `Monthly AI limit reached ($${monthlyCost.toFixed(2)}/$${threshold}). Upgrade to continue using AI features.`,
      };
    }

    // Soft warning at 90%
    if (monthlyCost >= threshold * 0.9) {
      return {
        canUse: true,
        reason: `Warning: Approaching monthly AI limit ($${monthlyCost.toFixed(2)}/$${threshold})`,
      };
    }

    return { canUse: true };
  } catch (error) {
    console.error("[AI LIMIT] Error checking AI limit:", error);
    return { canUse: false, reason: "Error checking usage limits" };
  }
}

// Get usage stats for dashboard
export async function getUsageStats(userId: string) {
  const monthlyCost = await getUserMonthlyCost(userId);

  const user = await db.query.profiles.findFirst({
    where: eq(profiles.id, userId),
    columns: { subscriptionTier: true },
  });

  const planId = user?.subscriptionTier || "free";
  const threshold =
    ALERT_THRESHOLDS[planId as keyof typeof ALERT_THRESHOLDS] || 10;

  return {
    currentCost: monthlyCost,
    monthlyLimit: threshold,
    percentageUsed:
      threshold > 0 ? Math.round((monthlyCost / threshold) * 100) : 0,
    remaining: Math.max(0, threshold - monthlyCost),
    planId,
  };
}
