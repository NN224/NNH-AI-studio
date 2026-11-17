import { eq, and, sql } from "drizzle-orm";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { googleAccounts, profiles } from "@/lib/db/schema";
import { normalizePlan } from "@/lib/config/subscription-plans";
import {
  decideLifecycleAction,
  disconnectDate,
  type LifecycleAction,
} from "@/lib/account-lifecycle/policy";
import {
  buildPauseEmail,
  buildDisconnectEmail,
} from "@/lib/account-lifecycle/emails";
import { sendEmail } from "@/lib/email/send-email";
import { getOAuth2Client } from "@/lib/google/auth";
import { expireManualPlans } from "@/lib/billing/manual-plan-expiry";

type CandidateRow = {
  id: string;
  email: string | null;
  full_name: string | null;
  subscription_tier: string | null;
  sync_paused_at: string | Date | null;
  last_sign_in_at: string | Date | null;
  has_connected: boolean;
};

interface DecisionRecord {
  profileId: string;
  action: LifecycleAction;
  email: string | null;
  fullName: string | null;
}

function toDateOrNull(value: string | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function maskEmail(email: string | null): string {
  if (!email) return "unknown";
  const parts = email.split("@");
  if (parts[0].length <= 3) {
    return `${parts[0]}***@${parts[1] ?? ""}`;
  }
  return `${parts[0].slice(0, 3)}***@${parts[1] ?? ""}`;
}

async function handlePauseDecision(
  dec: DecisionRecord,
  now: Date,
): Promise<void> {
  await db
    .update(profiles)
    .set({ syncPausedAt: now })
    .where(eq(profiles.id, dec.profileId));

  if (dec.email) {
    const emailData = buildPauseEmail({
      name: dec.fullName,
      disconnectOn: disconnectDate(now),
    });
    await sendEmail({
      to: dec.email,
      subject: emailData.subject,
      html: emailData.html,
    });
  }
}

async function handleResumeDecision(dec: DecisionRecord): Promise<void> {
  await db
    .update(profiles)
    .set({ syncPausedAt: null })
    .where(eq(profiles.id, dec.profileId));
}

async function handleDisconnectDecision(
  dec: DecisionRecord,
  logger: { warn: (msg: string, ...args: unknown[]) => void },
): Promise<void> {
  const connectedAccounts = await db
    .select({
      id: googleAccounts.id,
      refreshToken: googleAccounts.refreshToken,
    })
    .from(googleAccounts)
    .where(
      and(
        eq(googleAccounts.profileId, dec.profileId),
        eq(googleAccounts.status, "connected"),
      ),
    );

  const oauth2Client = getOAuth2Client();

  for (const acc of connectedAccounts) {
    if (acc.refreshToken) {
      try {
        await oauth2Client.revokeToken(acc.refreshToken);
      } catch (err) {
        logger.warn(`Failed to revoke token for account ${acc.id}:`, err);
      }
    }
  }

  const now = new Date();
  await db
    .update(googleAccounts)
    .set({ status: "disconnected", updatedAt: now })
    .where(
      and(
        eq(googleAccounts.profileId, dec.profileId),
        eq(googleAccounts.status, "connected"),
      ),
    );

  await db
    .update(profiles)
    .set({ syncPausedAt: null })
    .where(eq(profiles.id, dec.profileId));

  if (dec.email) {
    const emailData = buildDisconnectEmail({ name: dec.fullName });
    await sendEmail({
      to: dec.email,
      subject: emailData.subject,
      html: emailData.html,
    });
  }
}

export const accountLifecycle = inngest.createFunction(
  {
    id: "account-lifecycle",
    name: "Account: Inactive Free Lifecycle",
    retries: 2,
  },
  [{ cron: "0 4 * * *" }, { event: "app/cron.account_lifecycle" }],
  async ({ step, logger }) => {
    const now = new Date();
    const mode =
      process.env.ACCOUNT_LIFECYCLE_MODE === "enforce" ? "enforce" : "dry-run";

    // Billing, not lifecycle policy: runs in dry-run too, and first, so an
    // ended grant is judged as Free below.
    await step.run("expire-manual-plans", async () => {
      const ids = await expireManualPlans(now);
      logger.info(`[account-lifecycle] Expired manual plans: ${ids.length}`);
      return ids;
    });

    const candidates = await step.run("load-candidates", async () => {
      const result = await db.execute<CandidateRow>(sql`
        select
          p.id,
          p.email,
          p.full_name,
          p.subscription_tier,
          p.sync_paused_at,
          u.last_sign_in_at,
          exists(
            select 1 from google_accounts g
            where g.profile_id = p.id and g.status = 'connected'
          ) as has_connected
        from profiles p
        join auth.users u on u.id = p.id
        where not exists (
          select 1 from google_accounts d
          where d.profile_id = p.id and d.is_demo
        )
      `);

      return (
        (result as unknown as { rows: CandidateRow[] }).rows ?? result
      ).map((row) => ({
        ...row,
        sync_paused_at: row.sync_paused_at
          ? new Date(row.sync_paused_at)
          : null,
        last_sign_in_at: row.last_sign_in_at
          ? new Date(row.last_sign_in_at)
          : null,
      }));
    });

    const decisions = await step.run("decide", async () => {
      const actionDecisions: DecisionRecord[] = candidates.map((c) => {
        const plan = normalizePlan(c.subscription_tier);
        // Step results are JSON across Inngest steps, so the Dates from
        // load-candidates arrive here as strings and must be rebuilt.
        const lastSignInAt = toDateOrNull(c.last_sign_in_at);
        const syncPausedAt = toDateOrNull(c.sync_paused_at);
        const action = decideLifecycleAction({
          plan,
          hasConnectedGoogle: Boolean(c.has_connected),
          lastSignInAt,
          syncPausedAt,
          now,
        });

        return {
          profileId: c.id,
          action,
          email: c.email,
          fullName: c.full_name,
        };
      });

      const counts = { none: 0, pause: 0, resume: 0, disconnect: 0 };
      for (const d of actionDecisions) {
        counts[d.action] = (counts[d.action] ?? 0) + 1;
        if (d.action !== "none") {
          logger.info(
            `[account-lifecycle] [${mode}] Action: ${d.action}, Profile: ${d.profileId}, Email: ${maskEmail(d.email)}`,
          );
        }
      }

      logger.info(
        `[account-lifecycle] [${mode}] Summary: total=${candidates.length}, pause=${counts.pause}, resume=${counts.resume}, disconnect=${counts.disconnect}, none=${counts.none}`,
      );

      return actionDecisions;
    });

    if (mode === "dry-run") {
      return {
        mode,
        decisions: decisions.map((d) => ({
          profileId: d.profileId,
          action: d.action,
        })),
      };
    }

    const counts = { pause: 0, resume: 0, disconnect: 0 };

    for (const dec of decisions) {
      if (dec.action === "none") continue;

      await step.run(`${dec.action}-${dec.profileId}`, async () => {
        if (dec.action === "pause") {
          await handlePauseDecision(dec, now);
        } else if (dec.action === "resume") {
          await handleResumeDecision(dec);
        } else if (dec.action === "disconnect") {
          await handleDisconnectDecision(dec, logger);
        }
      });

      counts[dec.action] = (counts[dec.action] ?? 0) + 1;
    }

    return { mode, counts };
  },
);
