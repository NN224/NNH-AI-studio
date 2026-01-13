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

// ==================== TYPES ====================

type ActionState<T = void> = {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
};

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

// ==================== SERVER ACTIONS ====================

/**
 * Submit a handoff request when the AI can't help
 */
export async function submitHandoffRequest(
  input: z.infer<typeof handoffSchema>,
): Promise<ActionState<{ ticketId: string }>> {
  try {
    // Validate input
    const validated = handoffSchema.safeParse(input);
    if (!validated.success) {
      return {
        success: false,
        fieldErrors: validated.error.flatten().fieldErrors,
      };
    }

    const {
      sessionId,
      email,
      name,
      message,
      conversationSummary,
      unresolvedQuery,
    } = validated.data;

    // Find the session
    const session = await db.query.widgetChatSessions.findFirst({
      where: eq(widgetChatSessions.sessionId, sessionId),
    });

    if (!session) {
      return {
        success: false,
        error: "Session not found",
      };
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
        name: name || null,
        message,
        conversationSummary: conversationSummary || null,
        unresolvedQuery: unresolvedQuery || null,
        status: "pending",
      })
      .returning();

    // Send email notification to support team
    await sendEmail({
      to: "support@nnh.ae",
      subject: `🎫 New Support Request from ${name || email}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #F97316;">New Support Request</h2>

          <div style="background: #f5f5f5; padding: 16px; border-radius: 8px; margin: 16px 0;">
            <p><strong>From:</strong> ${name || "Not provided"}</p>
            <p><strong>Email:</strong> <a href="mailto:${email}">${email}</a></p>
            <p><strong>Ticket ID:</strong> ${request.id}</p>
          </div>

          <h3>Message:</h3>
          <div style="background: #fff; border: 1px solid #ddd; padding: 16px; border-radius: 8px;">
            <p>${message}</p>
          </div>

          ${
            conversationSummary
              ? `
          <h3>Conversation Summary:</h3>
          <div style="background: #f9f9f9; padding: 16px; border-radius: 8px; font-size: 14px;">
            <pre style="white-space: pre-wrap; font-family: inherit;">${conversationSummary}</pre>
          </div>
          `
              : ""
          }

          ${
            unresolvedQuery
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

    return {
      success: true,
      data: { ticketId: request.id },
    };
  } catch (error) {
    console.error("Handoff request error:", error);
    return {
      success: false,
      error: "Failed to submit request. Please try again.",
    };
  }
}

/**
 * Submit feedback for a chat message
 */
export async function submitChatFeedback(
  input: z.infer<typeof feedbackSchema>,
): Promise<ActionState> {
  try {
    // Validate input
    const validated = feedbackSchema.safeParse(input);
    if (!validated.success) {
      return {
        success: false,
        fieldErrors: validated.error.flatten().fieldErrors,
      };
    }

    const { messageId, rating } = validated.data;

    // Update message with feedback
    await db
      .update(widgetChatMessages)
      .set({ feedback: rating })
      .where(eq(widgetChatMessages.id, messageId));

    return { success: true };
  } catch (error) {
    console.error("Feedback error:", error);
    return {
      success: false,
      error: "Failed to submit feedback",
    };
  }
}

/**
 * Get conversation summary for handoff
 */
export async function getConversationSummary(
  sessionId: string,
): Promise<ActionState<{ summary: string; lastQuery: string }>> {
  try {
    // Find session
    const session = await db.query.widgetChatSessions.findFirst({
      where: eq(widgetChatSessions.sessionId, sessionId),
    });

    if (!session) {
      return {
        success: false,
        error: "Session not found",
      };
    }

    // Get recent messages
    const messages = await db.query.widgetChatMessages.findMany({
      where: eq(widgetChatMessages.sessionId, session.id),
      orderBy: (messages, { desc }) => [desc(messages.createdAt)],
      limit: 10,
    });

    if (messages.length === 0) {
      return {
        success: true,
        data: { summary: "No conversation history", lastQuery: "" },
      };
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
      success: true,
      data: {
        summary,
        lastQuery: lastUserMessage?.content || "",
      },
    };
  } catch (error) {
    console.error("Summary error:", error);
    return {
      success: false,
      error: "Failed to get conversation summary",
    };
  }
}
