"use server";

import { db } from "@/lib/db";
import {
  widgetChatSessions,
  widgetChatMessages,
  widgetHandoffRequests,
} from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { sendEmail } from "@/lib/email/send-email";
import { createPublicAction } from "@/lib/safe-action";

// ==================== VALIDATION SCHEMAS ====================

const handoffSchema = z.object({
  sessionId: z.string().min(1, "Session ID is required"),
  email: z.string().email("Valid email is required"),
  name: z.string().optional(),
  message: z.string().min(10, "Message must be at least 10 characters"),
  conversationSummary: z.string().optional(),
  unresolvedQuery: z.string().optional(),
});

const feedbackSchema = z.object({
  sessionId: z.string().min(1, "Session ID is required"),
  messageId: z.string().uuid("Valid message ID is required"),
  rating: z.enum(["helpful", "not_helpful"]),
  comment: z.string().optional(),
});

const conversationSummarySchema = z.object({
  sessionId: z.string().min(1, "Session ID is required"),
});

// ==================== SERVER ACTIONS ====================

/**
 * Submit a handoff request when the AI can't help
 * Public action - no authentication required
 */
export const submitHandoffRequestAction = createPublicAction(
  handoffSchema,
  async (input, _ctx) => {
    const {
      sessionId,
      email,
      name,
      message,
      conversationSummary,
      unresolvedQuery,
    } = input;

    // Find the session
    const session = await db.query.widgetChatSessions.findFirst({
      where: eq(widgetChatSessions.sessionId, sessionId),
    });

    if (session === undefined || session === null) {
      throw new Error("Session not found");
    }

    // Mark session as handoff requested
    await db
      .update(widgetChatSessions)
      .set({ handoffRequested: true })
      .where(eq(widgetChatSessions.id, session.id));

    // Create handoff request
    const [request] = await db
      .insert(widgetHandoffRequests)
      .values({
        sessionId: session.id,
        email,
        name: (name ?? "").trim() !== "" ? name : null,
        message,
        conversationSummary:
          (conversationSummary ?? "").trim() !== ""
            ? conversationSummary
            : null,
        unresolvedQuery:
          (unresolvedQuery ?? "").trim() !== "" ? unresolvedQuery : null,
        status: "pending",
      })
      .returning();

    // Send email notification to support team
    await sendEmail({
      to: "support@nnh.ae",
      subject: `🎫 New Support Request from ${(name ?? "").trim() !== "" ? name : email}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #F97316;">New Support Request</h2>

          <div style="background: #f5f5f5; padding: 16px; border-radius: 8px; margin: 16px 0;">
            <p><strong>From:</strong> ${(name ?? "").trim() !== "" ? name : "Not provided"}</p>
            <p><strong>Email:</strong> <a href="mailto:${email}">${email}</a></p>
            <p><strong>Ticket ID:</strong> ${request.id}</p>
          </div>

          <h3>Message:</h3>
          <div style="background: #fff; border: 1px solid #ddd; padding: 16px; border-radius: 8px;">
            <p>${message}</p>
          </div>

          ${
            (conversationSummary ?? "").trim() !== ""
              ? `
          <h3>Conversation Summary:</h3>
          <div style="background: #f9f9f9; padding: 16px; border-radius: 8px; font-size: 14px;">
            <pre style="white-space: pre-wrap; font-family: inherit;">${conversationSummary}</pre>
          </div>
          `
              : ""
          }

          ${
            (unresolvedQuery ?? "").trim() !== ""
              ? `
          <h3>Last Question:</h3>
          <div style="background: #fff3e0; padding: 16px; border-radius: 8px;">
            <p>${unresolvedQuery}</p>
          </div>
          `
              : ""
          }

          <hr style="margin: 24px 0; border: none; border-top: 1px solid #ddd;" />
          <p style="color: #666; font-size: 12px;">
            This request was submitted via the NNH AI Studio chat widget.
          </p>
        </div>
      `,
    });

    return { ticketId: request.id };
  },
);

/**
 * Submit feedback for a chat message
 * Public action - no authentication required
 */
export const submitChatFeedbackAction = createPublicAction(
  feedbackSchema,
  async (input, _ctx) => {
    const { messageId, rating } = input;

    // Update message with feedback
    await db
      .update(widgetChatMessages)
      .set({ feedback: rating })
      .where(eq(widgetChatMessages.id, messageId));

    return undefined;
  },
);

/**
 * Get conversation summary for handoff
 * Public action - no authentication required
 */
export const getConversationSummaryAction = createPublicAction(
  conversationSummarySchema,
  async (input, _ctx) => {
    const { sessionId } = input;

    // Find session
    const session = await db.query.widgetChatSessions.findFirst({
      where: eq(widgetChatSessions.sessionId, sessionId),
    });

    if (session === undefined || session === null) {
      throw new Error("Session not found");
    }

    // Get recent messages
    const messages = await db.query.widgetChatMessages.findMany({
      where: eq(widgetChatMessages.sessionId, session.id),
      orderBy: (messages, { desc }) => [desc(messages.createdAt)],
      limit: 10,
    });

    if (messages.length === 0) {
      return { summary: "No conversation history", lastQuery: "" };
    }

    // Build summary
    const reversed = messages.reverse();
    const summary = reversed
      .map(
        (m) =>
          `${m.role === "user" ? "User" : "AI"}: ${m.content.slice(0, 100)}...`,
      )
      .join("\n");

    // Get last user message
    const lastUserMessage = reversed.filter((m) => m.role === "user").pop();

    return {
      summary,
      lastQuery: lastUserMessage?.content ?? "",
    };
  },
);
