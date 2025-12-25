// lib/inngest/utils/notifications.ts

interface NegativeReviewNotificationData {
  reviewerName: string;
  starRating: number;
  comment: string | null;
  locationName: string;
  reviewDate: Date;
  userEmail: string;
}

/**
 * Send email notification for negative reviews
 *
 * TODO: Integrate with Resend or your email service
 * For now, this logs the notification and can be extended later
 */
export async function sendNegativeReviewNotification(
  data: NegativeReviewNotificationData
): Promise<{ success: boolean; error?: string }> {
  try {
    // Check if email service is configured
    if (!process.env.RESEND_API_KEY && !process.env.SENDGRID_API_KEY) {
      console.log("[NOTIFICATION] Email service not configured. Logging notification:");
      console.log({
        type: "NEGATIVE_REVIEW_ALERT",
        to: data.userEmail,
        subject: `⚠️ Negative Review Alert: ${data.locationName}`,
        reviewerName: data.reviewerName,
        starRating: data.starRating,
        comment: data.comment,
        locationName: data.locationName,
        timestamp: new Date().toISOString(),
      });

      // Mock success for development
      return { success: true };
    }

    // TODO: Implement actual email sending
    // Example with Resend:
    /*
    const resend = new Resend(process.env.RESEND_API_KEY);

    await resend.emails.send({
      from: 'NNH AI Studio <alerts@yourdomain.com>',
      to: data.userEmail,
      subject: `⚠️ Negative Review Alert: ${data.locationName}`,
      html: `
        <h2>Urgent: Negative Review Received</h2>
        <p>A ${data.starRating}-star review was just posted for <strong>${data.locationName}</strong>.</p>

        <div style="background: #f9f9f9; padding: 15px; border-left: 4px solid #e74c3c; margin: 20px 0;">
          <p><strong>Reviewer:</strong> ${data.reviewerName}</p>
          <p><strong>Rating:</strong> ${'⭐'.repeat(data.starRating)}</p>
          <p><strong>Comment:</strong> ${data.comment || 'No comment provided'}</p>
          <p><strong>Date:</strong> ${data.reviewDate.toLocaleDateString()}</p>
        </div>

        <p>Please respond to this review as soon as possible to address the customer's concerns.</p>
        <a href="https://yourdomain.com/dashboard/reviews" style="background: #3498db; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; margin-top: 20px;">
          View & Respond
        </a>
      `,
    });
    */

    return { success: true };
  } catch (error) {
    console.error("Send notification error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Send notification for 3-star reviews (if notify is enabled)
 */
export async function sendThreeStarNotification(
  data: Omit<NegativeReviewNotificationData, "userEmail">
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("[NOTIFICATION] 3-star review notification:");
    console.log({
      type: "THREE_STAR_REVIEW_NOTICE",
      subject: `Notice: 3-Star Review for ${data.locationName}`,
      reviewerName: data.reviewerName,
      comment: data.comment,
      locationName: data.locationName,
      timestamp: new Date().toISOString(),
    });

    // TODO: Implement actual notification system
    // Could be in-app notification, Slack webhook, etc.

    return { success: true };
  } catch (error) {
    console.error("Send 3-star notification error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
