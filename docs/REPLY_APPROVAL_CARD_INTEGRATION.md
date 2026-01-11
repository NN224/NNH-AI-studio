# Reply Approval Card Integration

**Date:** 2025-06-XX  
**Status:** ✅ Complete  
**Related Feature:** Context-Aware AI Agent System - Review Reply Approval UX

## Overview

Completed the integration of the `ReplyApprovalCard` component to replace the mock review approval UI. When the Review Specialist generates a reply to a review, users now see a polished approval card with DNA badges, edit functionality, and proper posting capabilities.

## Problem

Previously, when the AI agent generated a review reply after calling `get_review_context`, it would:

- Show raw JSON output instead of a proper UI
- Use a mock `ReviewReplyApprovalCard` component with toast messages
- Not actually post replies to Google Business Profile

## Solution

### 1. Detection Logic Enhancement

Updated `agent-interface.tsx` to properly detect when a review reply needs approval:

```typescript
// Extract DNA settings from get_review_context tool result
const reviewContextData = toolInvocations.find(
  (tool) =>
    tool.state === "result" &&
    tool.toolName === "get_review_context" &&
    tool.result,
);

let dnaSettings: { tone: string; emojis: boolean; discount: boolean } | null =
  null;
let reviewId: string | null = null;

if (reviewContextData?.result) {
  const result = reviewContextData.result as {
    reviewId?: string;
    dnaSettings?: {
      tone: string;
      useEmojis: boolean;
      allowDiscount: boolean;
    };
  };
  reviewId = result.reviewId || null;
  if (result.dnaSettings) {
    dnaSettings = {
      tone: result.dnaSettings.tone,
      emojis: result.dnaSettings.useEmojis,
      discount: result.dnaSettings.allowDiscount || false,
    };
  }
}

// Check if this is a generated reply that needs approval
const isGeneratedReply =
  !isUser && reviewId && dnaSettings && messageText && messageText.length > 20;
```

**Key Insight:** The `get_review_context` tool returns DNA settings and reviewId, but the AI generates the actual reply text in the message content. By correlating these two pieces of information, we can show the approval card.

### 2. Component Integration

Replaced the old mock component with the real `ReplyApprovalCard`:

```typescript
{/* Reply Approval Card - Show when AI generates a review reply */}
{isGeneratedReply && reviewId && dnaSettings && (
  <div className="mt-2 w-full">
    <ReplyApprovalCard
      reviewId={reviewId}
      replyText={messageText}
      usedDNA={dnaSettings}
      onApprove={async (reviewId, replyText) => {
        try {
          await executeReplyToReview({ reviewId, replyText });
          toast.success(t("reply_posted_successfully"));
        } catch (error) {
          toast.error(t("error_posting_reply"));
          throw error;
        }
      }}
    />
  </div>
)}
```

### 3. Old Component Removal

Deleted the mock `ReviewReplyApprovalCard` function (lines 864-969) which was just showing toast messages without actual functionality.

### 4. Translation Keys

Added missing translation key `error_posting_reply` to both:

- `messages/en.json`: "Failed to post reply"
- `messages/ar.json`: "فشل في نشر الرد"

All other required keys already existed in the translation files.

## Files Modified

### `components/agent/agent-interface.tsx`

- **Lines 536-574:** Enhanced detection logic to extract DNA settings from `get_review_context` tool result
- **Lines 736-754:** Integrated `ReplyApprovalCard` with proper props and `onApprove` callback
- **Removed:** Lines 864-969 (old mock `ReviewReplyApprovalCard` component)

### `messages/en.json`

- **Line 6093:** Added `"error_posting_reply": "Failed to post reply"`

### `messages/ar.json`

- **Line 6091:** Added `"error_posting_reply": "فشل في نشر الرد"`

## Features

The integrated `ReplyApprovalCard` component provides:

1. **DNA Badge Display:**
   - Shows tone badge (e.g., "Professional", "Friendly")
   - Shows emoji badge if enabled
   - Shows discount badge if promotional content is included

2. **Edit Functionality:**
   - Click "Edit" button to modify the reply before posting
   - Edit in-place with textarea
   - Save or cancel editing

3. **Approval & Posting:**
   - "Approve & Post" button posts the reply to Google Business Profile
   - Shows loading state during posting
   - Success confirmation after posting
   - Error handling with toast messages

4. **Visual Feedback:**
   - Check icon and "Posted!" status after successful posting
   - Professional card design matching the dark theme
   - Proper spacing and alignment

## User Flow

1. User navigates to Reviews page
2. User clicks "Help me reply" or similar action
3. AI calls `get_review_context` tool to fetch DNA settings
4. AI generates reply text using DNA guidelines
5. **ReplyApprovalCard appears** showing:
   - Generated reply text
   - DNA badges (tone, emojis, discount)
   - Edit and Approve buttons
6. User can edit the reply if needed
7. User clicks "Approve & Post"
8. Reply posts to Google Business Profile via `executeReplyToReview`
9. Success toast appears
10. Card shows "Posted!" status

## Technical Notes

### Tool Correlation Pattern

The detection works by correlating:

- Tool invocation: `get_review_context` with result containing `reviewId` and `dnaSettings`
- Message content: AI-generated reply text in the same message

This pattern ensures we only show the approval card when both pieces of data are present in the same assistant message.

### Safety Checks

```typescript
const isGeneratedReply =
  !isUser && // Only for assistant messages
  reviewId && // Must have review ID
  dnaSettings && // Must have DNA settings
  messageText && // Must have reply text
  messageText.length > 20; // Ignore very short messages
```

### Error Handling

The `onApprove` callback properly handles errors:

- Wraps `executeReplyToReview` in try-catch
- Shows success toast on completion
- Shows error toast on failure
- Re-throws error to allow card to handle loading states

## Testing Checklist

- [x] TypeScript compiles with no errors
- [ ] Navigate to Reviews page
- [ ] Ask "Help me reply to pending reviews"
- [ ] Verify ReplyApprovalCard appears
- [ ] Verify DNA badges display correctly
- [ ] Test Edit functionality
- [ ] Test Approve & Post button
- [ ] Verify reply posts to Google Business Profile
- [ ] Verify success/error toast messages
- [ ] Test in both English and Arabic

## Related Documentation

- `docs/CONTEXT_AWARE_AGENT_REFACTORING.md` - Architecture overview
- `docs/REVIEW_SPECIALIST_ACTIVATION.md` - Review Specialist details
- `components/agent/tool-ui/reply-approval-card.tsx` - Component implementation
- `lib/ai/tools.ts` - Lines ~603-692 (`get_review_context` tool)
- `lib/agent/actions.ts` - Lines 36-67 (`executeReplyToReview` function)

## Next Steps

1. **End-to-End Testing:** Test the full reply approval flow with real Google Business Profile data
2. **Multiple Replies:** Verify handling when AI generates multiple replies in one conversation
3. **Error Scenarios:** Test error handling (invalid review ID, failed API call, network issues)
4. **DNA Customization:** Consider allowing users to tweak DNA settings before approval
5. **Batch Approvals:** Consider UI for approving multiple replies at once

## Success Metrics

- ✅ No TypeScript compilation errors
- ✅ Old mock component removed
- ✅ Translation keys added
- ✅ Proper integration with `executeReplyToReview`
- 🔄 Pending: Real-world testing with Google Business Profile

## Known Limitations

1. **Single Reply Pattern:** Currently assumes one reply per message. If AI generates multiple replies, only the last one will be detected.
2. **Text Length Threshold:** Uses simple >20 character check to filter out short messages. May need refinement.
3. **No Undo:** Once posted, cannot undo from the UI (would need to delete via Google Business Profile)

## Conclusion

The ReplyApprovalCard integration is complete and ready for testing. The UI now provides a professional, functional approval flow that matches the design system and properly posts replies to Google Business Profile.
