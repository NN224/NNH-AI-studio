import { eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  profiles,
  googleAccounts,
  locations,
  semanticSearchCache,
  widgetChatSessions,
  widgetChatMessages,
  widgetHandoffRequests,
  notificationSettings,
  notificationPreferences,
  notifications,
  reviewTemplates,
  removedLocations,
  aiUsageLog,
  chats,
  messages,
  agentInteractions,
} from "@/lib/db/schema";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email/send-email";
import { logger } from "@/lib/logger";
import { extractAvatarStoragePath } from "@/lib/account/profile-helpers";
import { isGoogleLoginUsedByOtherProfile } from "@/lib/google/shared-grant";

interface DeleteAccountParams {
  userId: string;
  email: string;
}

/**
 * Pure helper to verify case-insensitive, trimmed email match for account deletion confirmation.
 */
export function isEmailConfirmationMatching(
  actualEmail: string | null | undefined,
  confirmEmail: string | null | undefined,
): boolean {
  const actual = (actualEmail ?? "").trim().toLowerCase();
  const confirm = (confirmEmail ?? "").trim().toLowerCase();
  return actual !== "" && actual === confirm;
}

/**
 * Helper to determine candidate storage paths for user avatar cleanup.
 */
export function getAvatarStoragePaths(
  userId: string,
  avatarUrl?: string | null,
): string[] {
  const extensions = ["jpg", "jpeg", "png", "webp"];
  const paths = new Set<string>();

  for (const ext of extensions) {
    paths.add(`avatars/${userId}.${ext}`);
  }

  const storedPath = extractAvatarStoragePath(avatarUrl);
  if (storedPath) {
    paths.add(storedPath);
  }

  return Array.from(paths);
}

/**
 * Helper to identify whether a Stripe subscription is cancellable.
 */
export function isStripeSubscriptionCancellable(
  status: string | null | undefined,
): boolean {
  if (!status) return false;
  return status !== "canceled" && status !== "incomplete_expired";
}

/**
 * Orchestrates full, permanent account deletion for a user across external
 * providers, storage, database, and auth.
 */
export async function deleteAccountForUser({
  userId,
  email,
}: DeleteAccountParams): Promise<void> {
  logger.info({ action: "deleteAccount_start", userId });

  // 1. Fetch user's profile for Stripe IDs and avatar information
  const [profile] = await db
    .select({
      id: profiles.id,
      stripeCustomerId: profiles.stripeCustomerId,
      stripeSubscriptionId: profiles.stripeSubscriptionId,
      avatarUrl: profiles.avatarUrl,
    })
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);

  // (a) Cancel any active Stripe subscription immediately for the customer.
  // If Stripe fails, throw and stop (never delete data for someone who would keep being charged).
  if (profile?.stripeCustomerId || profile?.stripeSubscriptionId) {
    const { stripe } = await import("@/lib/stripe");
    const canceledIds = new Set<string>();

    if (profile.stripeCustomerId) {
      try {
        const subs = await stripe.subscriptions.list({
          customer: profile.stripeCustomerId,
          status: "all",
        });

        for (const sub of subs.data) {
          if (isStripeSubscriptionCancellable(sub.status)) {
            await stripe.subscriptions.cancel(sub.id);
            canceledIds.add(sub.id);
            logger.info({
              action: "deleteAccount_cancelStripeSubscription",
              userId,
              subscriptionId: sub.id,
            });
          }
        }
      } catch (stripeErr) {
        logger.error({
          action: "deleteAccount_cancelStripeCustomerFailed",
          userId,
          error:
            stripeErr instanceof Error ? stripeErr.message : String(stripeErr),
        });
        throw stripeErr;
      }
    }

    if (
      profile.stripeSubscriptionId &&
      !canceledIds.has(profile.stripeSubscriptionId)
    ) {
      try {
        const sub = await stripe.subscriptions.retrieve(
          profile.stripeSubscriptionId,
        );
        if (isStripeSubscriptionCancellable(sub.status)) {
          await stripe.subscriptions.cancel(profile.stripeSubscriptionId);
          logger.info({
            action: "deleteAccount_cancelStripeSubscription",
            userId,
            subscriptionId: profile.stripeSubscriptionId,
          });
        }
      } catch (stripeErr: unknown) {
        const errorObj = stripeErr as { code?: string };
        if (errorObj?.code !== "resource_missing") {
          logger.error({
            action: "deleteAccount_cancelStripeSubscriptionFailed",
            userId,
            error:
              stripeErr instanceof Error
                ? stripeErr.message
                : String(stripeErr),
          });
          throw stripeErr;
        }
      }
    }
  }

  // (b) Revoke each Google account's refresh token at Google (ignore failures, log only).
  const userGoogleAccounts = await db
    .select({
      id: googleAccounts.id,
      refreshToken: googleAccounts.refreshToken,
      googleEmail: googleAccounts.googleEmail,
      isDemo: googleAccounts.isDemo,
    })
    .from(googleAccounts)
    .where(eq(googleAccounts.profileId, userId));

  for (const account of userGoogleAccounts) {
    if (await isGoogleLoginUsedByOtherProfile(account.googleEmail, userId)) {
      continue;
    }
    // A demo account's token is a sentinel that must never reach Google.
    if (account.refreshToken && !account.isDemo) {
      try {
        await fetch("https://oauth2.googleapis.com/revoke", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ token: account.refreshToken }).toString(),
        });
        logger.info({
          action: "deleteAccount_revokeGoogleTokenSuccess",
          userId,
          accountId: account.id,
        });
      } catch (revokeErr) {
        logger.warn({
          action: "deleteAccount_revokeGoogleTokenFailed",
          userId,
          accountId: account.id,
          error:
            revokeErr instanceof Error ? revokeErr.message : String(revokeErr),
        });
      }
    }
  }

  // (c) Delete the user's avatar file from the avatars bucket using the admin storage client.
  const adminClient = createServiceRoleClient();
  const avatarFiles = getAvatarStoragePaths(userId, profile?.avatarUrl);

  if (avatarFiles.length > 0) {
    try {
      const { error: storageError } = await adminClient.storage
        .from("avatars")
        .remove(avatarFiles);

      if (storageError) {
        logger.warn({
          action: "deleteAccount_removeAvatarFailed",
          userId,
          error: storageError.message,
        });
      } else {
        logger.info({
          action: "deleteAccount_removeAvatarSuccess",
          userId,
        });
      }
    } catch (storageErr) {
      logger.warn({
        action: "deleteAccount_removeAvatarFailed",
        userId,
        error:
          storageErr instanceof Error ? storageErr.message : String(storageErr),
      });
    }
  }

  // (d) Delete DB data in one transaction.
  await db.transaction(async (tx) => {
    // 1. Gather user's connected google accounts & locations
    const userAccounts = await tx
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, userId));
    const accountIds = userAccounts.map((a) => a.id);

    let userLocationIds: string[] = [];
    if (accountIds.length > 0) {
      const userLocs = await tx
        .select({ id: locations.id })
        .from(locations)
        .where(inArray(locations.accountId, accountIds));
      userLocationIds = userLocs.map((l) => l.id);
    }

    // 2. Remove unconstrained cache table rows (semantic_search_cache has no FK to locations)
    if (userLocationIds.length > 0) {
      await tx
        .delete(semanticSearchCache)
        .where(inArray(semanticSearchCache.locationId, userLocationIds));
    }

    // 3. Remove widget chat sessions and related messages/handoffs (FK onDelete is set null)
    const userWidgetSessions = await tx
      .select({ id: widgetChatSessions.id })
      .from(widgetChatSessions)
      .where(eq(widgetChatSessions.userId, userId));
    const widgetSessionIds = userWidgetSessions.map((s) => s.id);

    if (widgetSessionIds.length > 0) {
      await tx
        .delete(widgetHandoffRequests)
        .where(inArray(widgetHandoffRequests.sessionId, widgetSessionIds));
      await tx
        .delete(widgetChatMessages)
        .where(inArray(widgetChatMessages.sessionId, widgetSessionIds));
      await tx
        .delete(widgetChatSessions)
        .where(inArray(widgetChatSessions.id, widgetSessionIds));
    }

    // 4. Clean user chats, messages, and interactions
    const userChats = await tx
      .select({ id: chats.id })
      .from(chats)
      .where(eq(chats.userId, userId));
    const chatIds = userChats.map((c) => c.id);

    if (chatIds.length > 0) {
      await tx
        .delete(agentInteractions)
        .where(inArray(agentInteractions.chatId, chatIds));
      await tx.delete(messages).where(inArray(messages.chatId, chatIds));
      await tx.delete(chats).where(inArray(chats.id, chatIds));
    }

    // 5. Clean user-specific tables referencing profile directly
    await tx
      .delete(notificationSettings)
      .where(eq(notificationSettings.userId, userId));
    await tx
      .delete(notificationPreferences)
      .where(eq(notificationPreferences.profileId, userId));
    await tx.delete(notifications).where(eq(notifications.profileId, userId));
    await tx
      .delete(reviewTemplates)
      .where(eq(reviewTemplates.profileId, userId));
    await tx
      .delete(removedLocations)
      .where(eq(removedLocations.profileId, userId));
    await tx.delete(aiUsageLog).where(eq(aiUsageLog.userId, userId));

    // 6. Delete profiles row.
    // Deleting profiles cascades to google_accounts -> locations -> business_dna,
    // reviews, media, keywords, keyword_preferences, posts, suggested_posts,
    // review_patterns, internal_tickets, improvement_plans, agent_actions,
    // location_performance_cache, business_memory, learned_patterns, etc.
    await tx.delete(profiles).where(eq(profiles.id, userId));
  });

  logger.info({ action: "deleteAccount_dbTransactionSuccess", userId });

  // (e) Delete the Supabase auth user with the admin client.
  const { error: deleteAuthError } =
    await adminClient.auth.admin.deleteUser(userId);
  if (deleteAuthError) {
    logger.error({
      action: "deleteAccount_deleteAuthUserFailed",
      userId,
      error: deleteAuthError.message,
    });
    throw new Error(
      `Failed to delete authentication user: ${deleteAuthError.message}`,
    );
  }
  logger.info({ action: "deleteAccount_deleteAuthUserSuccess", userId });

  // (f) Send a short confirmation email to the address captured before deletion.
  // A demo account's mailbox does not exist.
  if (userGoogleAccounts.some((account) => account.isDemo)) {
    logger.info({ action: "deleteAccount_complete", userId });
    return;
  }
  try {
    await sendEmail({
      to: email,
      subject: "Your NNH AI Studio account has been deleted",
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #18181b;">
          <h2 style="font-size: 20px; font-weight: 600; margin-bottom: 16px;">Your NNH AI Studio account has been deleted</h2>
          <p style="font-size: 14px; line-height: 1.6; color: #52525b; margin-bottom: 12px;">
            This email confirms that your account associated with <strong>${email}</strong> has been permanently deleted along with all location data, AI drafts, and configurations.
          </p>
          <p style="font-size: 14px; line-height: 1.6; color: #52525b; margin-bottom: 12px;">
            Your Google Business Profile itself remains unaffected. Any active subscription was canceled immediately.
          </p>
          <p style="font-size: 13px; line-height: 1.5; color: #71717a; margin-top: 24px; border-top: 1px solid #e4e4e7; padding-top: 16px;">
            If you did not request this deletion, please contact support immediately.
          </p>
        </div>
      `,
    });
    logger.info({
      action: "deleteAccount_sendConfirmationEmailSuccess",
      userId,
    });
  } catch (emailErr) {
    logger.warn({
      action: "deleteAccount_sendConfirmationEmailFailed",
      userId,
      error: emailErr instanceof Error ? emailErr.message : String(emailErr),
    });
  }

  logger.info({ action: "deleteAccount_complete", userId });
}
