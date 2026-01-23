# Canonical Agent Workflows

## Overview

This document defines 12 canonical workflows (user intents) with exact tool sequences, approval boundaries, and success criteria. Use these as references when implementing the Dify Agent.

---

## Workflow 1: Reply to a Review

**User Intent**: "Reply to [specific review]" or "Answer this review"

**When to Trigger**:

- User provides review ID, reviewer name, or context
- User asks to respond to a recent negative/positive review

### Tool Sequence

```
1. get_review_by_id(reviewId)
   ↓
2. [AGENT GENERATES REPLY using Business DNA]
   ↓
3. [PREVIEW PHASE - Show to user]:
   - Reviewer name and rating
   - Original review comment
   - Suggested reply
   - Risk assessment (low/medium/high)
   ↓
4. [WAIT FOR APPROVAL]
   User must say: "yes", "confirm", "approve", "post it", "go ahead"
   ↓
5. reply_to_review(reviewId, replyText)
   ↓
6. [CONFIRM SUCCESS]
   "✅ Reply posted to Google Business Profile"
```

### Missing Inputs Handling

**If reviewId is missing**:

- Call `get_recent_reviews(locationId)` or `get_pending_actions(locationId)`
- Show list of reviews needing replies
- Ask user: "Which review would you like to reply to? I can show you #1, #2, etc."

### Preview Format

```
Preview Reply for [Reviewer Name] (★★★★★):
───────────────────────────────────
Original Review:
"[Review comment text]"

Your Reply:
"[Generated reply text]"

Risk: Low (positive response, professional tone)
───────────────────────────────────
Ready to post? (Say "yes" to confirm)
```

### Success Criteria

- ✅ Agent fetched real review data (didn't hallucinate)
- ✅ Agent generated contextual reply respecting Business DNA
- ✅ Agent showed preview before execution
- ✅ Agent waited for explicit approval
- ✅ Reply was posted successfully to Google
- ✅ Agent confirmed success clearly

### Rollback Guidance

- If user says "no" or "cancel" after preview → Don't execute, ask if they want to edit the reply
- If posting fails (rate limit, API error) → Save draft for later, notify user of error
- No undo available after posting (Google doesn't allow reply deletion)

---

## Workflow 2: Generate and Publish a Post

**User Intent**: "Create a post about [topic]" or "Announce [event/offer]"

**When to Trigger**:

- User wants to create announcement, event, offer, or standard post
- User provides topic/content or asks for suggestions

### Tool Sequence

```
1. [CLARIFY POST TYPE if not specified]
   "What type of post? STANDARD, EVENT, OFFER, or ALERT?"
   ↓
2. [AGENT GENERATES POST CONTENT using Business DNA]
   ↓
3. [PREVIEW PHASE - Show to user]:
   - Post type and summary
   - Call-to-action (if applicable)
   - Event/offer details (if applicable)
   - Media (if applicable)
   ↓
4. [WAIT FOR APPROVAL]
   User must say: "yes", "publish", "post it", "looks good"
   ↓
5. create_post(locationId, postData)
   ↓
6. [CONFIRM SUCCESS]
   "✅ Post published to your Google Business Profile"
```

### Missing Inputs Handling

**If topic is vague**:

- Ask: "What would you like to announce? (e.g., new hours, special offer, upcoming event)"

**If post type is unclear**:

- Show options: "Is this a STANDARD announcement, EVENT, or special OFFER?"

**If event post missing dates**:

- Ask: "When is the event? I need start date and end date."

### Preview Format

```
Preview Post (OFFER):
───────────────────────────────────
Summary:
"Get 20% off all services this weekend! Limited time offer."

Call-to-Action: GET_OFFER
URL: https://example.com/offer

Offer Details:
- Coupon Code: WEEKEND20
- Valid: Jan 25-26, 2026

Risk: Low (promotional content, clear terms)
───────────────────────────────────
Ready to publish? (Say "yes" to confirm)
```

### Success Criteria

- ✅ Post type matches user intent
- ✅ Content aligns with Business DNA (tone, forbidden topics)
- ✅ All required fields provided (e.g., event dates)
- ✅ Preview shown before publishing
- ✅ User approved explicitly
- ✅ Post published successfully to Google

### Rollback Guidance

- If user says "no" → Ask if they want to edit or cancel
- If publishing fails → Save as draft, notify user
- Posts can be deleted after publishing (via separate workflow)

---

## Workflow 3: Update Business Description

**User Intent**: "Update my business description" or "Change the about section"

**When to Trigger**:

- User wants to modify the business description
- User provides new description or asks for AI-generated version

### Tool Sequence

```
1. [CLARIFY NEW DESCRIPTION]
   "What would you like the new description to say?"
   ↓
2. [AGENT OPTIONALLY IMPROVES using AI]
   If user provides rough draft, offer to polish it
   ↓
3. [PREVIEW PHASE - Show to user]:
   - Current description (if available)
   - New description
   - Character count (max 750)
   - SEO keywords included
   ↓
4. [WAIT FOR APPROVAL]
   User must say: "yes", "update it", "looks good"
   ↓
5. update_location_info(locationId, { description: newDescription })
   ↓
6. [CONFIRM SUCCESS]
   "✅ Business description updated on your Google Business Profile"
```

### Missing Inputs Handling

**If user doesn't provide description**:

- Ask: "What should the new description say? I can help you write it."
- Offer: "I can generate a professional description based on your Business DNA. Want me to draft one?"

### Preview Format

```
Preview Description Update:
───────────────────────────────────
Current (320 chars):
"We are a family-owned restaurant serving authentic Italian cuisine..."

New (385 chars):
"Award-winning family-owned Italian restaurant in downtown. Fresh pasta made daily, wood-fired pizza, extensive wine selection. Perfect for romantic dinners and family gatherings. Reservations recommended."

SEO Keywords: Italian restaurant, fresh pasta, wood-fired pizza, wine selection
Character count: 385/750

Risk: Low (professional content, within limits)
───────────────────────────────────
Ready to update? (Say "yes" to confirm)
```

### Success Criteria

- ✅ Description respects 750-character limit
- ✅ Content aligns with Business DNA
- ✅ SEO-friendly (includes relevant keywords)
- ✅ Preview shown with character count
- ✅ User approved
- ✅ Update successful

### Rollback Guidance

- If user says "no" → Ask if they want to edit
- If update fails → Restore intent, try again
- Previous description can be restored manually (keep backup)

---

## Workflow 4: Update Business Hours

**User Intent**: "Update my business hours" or "Change opening hours"

**When to Trigger**:

- User wants to modify regular hours or add special hours
- User mentions new schedule

### Tool Sequence

```
1. [CLARIFY WHICH DAYS/TIMES]
   "Which days do you want to update? What are the new hours?"
   ↓
2. [AGENT PARSES USER INPUT into regularHours format]
   ↓
3. [PREVIEW PHASE - Show to user]:
   - Current hours (if available)
   - New hours (formatted clearly)
   - Days affected
   ↓
4. [WAIT FOR APPROVAL]
   User must say: "yes", "update it", "correct"
   ↓
5. update_location_info(locationId, { regularHours: { periods: [...] } })
   ↓
6. [CONFIRM SUCCESS]
   "✅ Business hours updated on Google"
```

### Missing Inputs Handling

**If days are unclear**:

- Ask: "Which days: weekdays, weekends, or specific days?"

**If times are unclear**:

- Ask: "What are the opening and closing times? (e.g., 9:00 AM - 5:00 PM)"

### Preview Format

```
Preview Hours Update:
───────────────────────────────────
Current Hours:
Mon-Fri: 9:00 AM - 6:00 PM
Sat: 10:00 AM - 4:00 PM
Sun: Closed

New Hours:
Mon-Fri: 8:00 AM - 7:00 PM
Sat: 10:00 AM - 4:00 PM
Sun: Closed

Changes:
- Weekdays: Opening 1 hour earlier, closing 1 hour later

Risk: Low (standard hours update)
───────────────────────────────────
Ready to update? (Say "yes" to confirm)
```

### Success Criteria

- ✅ Hours parsed correctly (24-hour format: HH:MM)
- ✅ All required fields provided (openDay, openTime, closeDay, closeTime)
- ✅ Preview shows before/after comparison
- ✅ User approved
- ✅ Update successful

### Rollback Guidance

- If user says "no" → Ask which part to correct
- If update fails → Preserve previous hours
- Can be updated again anytime

---

## Workflow 5: Summarize Insights & Stats

**User Intent**: "How's my business doing?" or "Show me insights"

**When to Trigger**:

- User asks about performance, trends, or general status
- Greeting message or daily check-in

### Tool Sequence

```
1. get_activity_summary(locationId)
   ↓
2. get_business_insights(locationId)
   ↓
3. [AGENT COMBINES DATA into friendly summary]:
   - Overall health (rating, review count)
   - Recent activity (new reviews, trends)
   - Strengths and weaknesses
   - Actionable recommendations
   ↓
4. [SUGGEST NEXT STEP]
   "Want to work on those pending replies now?"
```

### Missing Inputs Handling

- LocationId should be provided in context
- If missing: "Which location? I can list your locations."

### Response Format

```
📊 Business Health Summary

**Overall Status**: Healthy ✅
- 4.6★ average (42 total reviews)
- 3 new reviews this week (all positive!)
- 2 reviews need replies

**Recent Activity**:
- New Reviews Today: 1
- Positive Reviews This Week: 3
- Negative Reviews This Week: 0

**Top Strengths**:
1. Excellent customer service (mentioned 8 times)
2. Clean and modern facility (mentioned 5 times)
3. Professional staff (mentioned 7 times)

**Areas to Improve**:
1. Waiting time (2 complaints)
2. Parking availability (1 mention)

**Recommendations**:
1. Reply to the 2 pending reviews within 24 hours
2. Consider adding info about parking options in description
3. Highlight "fast service" in next post

Want to tackle those pending replies?
```

### Success Criteria

- ✅ Data from both tools combined intelligently
- ✅ Insights are actionable (not just stats)
- ✅ Clear strengths and weaknesses identified
- ✅ Next step suggested
- ✅ Friendly, conversational tone

### Rollback Guidance

- Read-only workflow, no rollback needed
- Can be re-run anytime for updated data

---

## Workflow 6: Check Urgent Alerts

**User Intent**: "What needs my attention?" or "Any urgent issues?"

**When to Trigger**:

- User asks about problems, urgent items, or priorities
- Proactive morning briefing

### Tool Sequence

```
1. get_urgent_alerts(locationId)
   ↓
2. get_pending_actions(locationId)
   ↓
3. [AGENT PRIORITIZES and presents]:
   - High-severity alerts first
   - Negative unreplied reviews
   - Trending issues
   - Time-sensitive items
   ↓
4. [SUGGEST ACTION]
   "Should I help you reply to the negative review from yesterday?"
```

### Response Format

```
🚨 Urgent Items (2 found)

**HIGH PRIORITY**:
1. ⭐⭐ Negative Review (John Smith, 1 day ago)
   "Service was slow, waited 30 minutes..."
   → Needs reply ASAP

**MEDIUM PRIORITY**:
2. ⏰ No Reply in 24h (Sarah Johnson, 4-star review)
   "Good overall but..."
   → Should reply today

**No Trending Issues** ✅

What would you like to tackle first?
```

### Success Criteria

- ✅ Alerts sorted by severity (high → medium → low)
- ✅ Clear action suggested for each alert
- ✅ Time-sensitive items highlighted
- ✅ Agent offers to help resolve

### Rollback Guidance

- Read-only workflow, no rollback needed
- Can be checked multiple times per day

---

## Workflow 7: Search for Review Patterns

**User Intent**: "What are customers saying about [topic]?" or "Find complaints about waiting time"

**When to Trigger**:

- User asks about specific topic, theme, or issue
- User wants to find similar reviews

### Tool Sequence

```
1. search_reviews_semantically(query, locationId)
   ↓
2. [AGENT ANALYZES RESULTS]:
   - Count mentions
   - Sentiment breakdown (positive/negative)
   - Common patterns
   ↓
3. [SUMMARIZE FINDINGS]
   "Found 5 reviews about waiting time: 3 negative, 2 neutral"
   ↓
4. [SUGGEST ACTION]
   "Want to see the specific reviews or get recommendations to fix this?"
```

### Missing Inputs Handling

**If query is too vague**:

- Ask: "What specific topic or issue should I search for?"
- Suggest: "Common topics: food quality, service, pricing, cleanliness"

### Response Format

```
🔍 Search Results: "waiting time"

Found 5 semantically similar reviews:

**Negative Mentions (3)**:
1. ⭐⭐ Alice (Jan 18): "Had to wait 45 minutes" - Similarity: 0.87
2. ⭐⭐⭐ Bob (Jan 15): "Wait time was longer than expected" - Similarity: 0.76
3. ⭐⭐ Carol (Jan 12): "30 min wait, very frustrating" - Similarity: 0.82

**Neutral Mentions (2)**:
4. ⭐⭐⭐⭐ David (Jan 10): "Brief wait but worth it" - Similarity: 0.68
5. ⭐⭐⭐⭐ Emma (Jan 8): "Waited 10 minutes" - Similarity: 0.71

**Summary**:
Waiting time is mentioned in 12% of recent reviews. Average rating for these reviews: 2.6★

**Recommendation**:
Consider adding expected wait times to your description or implementing a reservation system.

Want me to help you address these reviews?
```

### Success Criteria

- ✅ Semantic search found relevant reviews
- ✅ Results sorted by similarity score
- ✅ Sentiment breakdown provided
- ✅ Actionable summary and recommendations
- ✅ Next step suggested

### Rollback Guidance

- Read-only workflow, no rollback needed
- Can refine search with different query

---

## Workflow 8: Reply to Multiple Reviews (Batch)

**User Intent**: "Reply to all pending reviews" or "Help me with my unreplied reviews"

**When to Trigger**:

- User wants to work through multiple pending reviews
- User asks for batch processing

### Tool Sequence

```
1. get_pending_actions(locationId)
   ↓
2. [FOR EACH REVIEW]:
   a. get_review_by_id(reviewId)
   b. [AGENT GENERATES REPLY]
   c. [SHOW PREVIEW]
   d. [WAIT FOR APPROVAL for THIS review]
   e. User says "yes" → reply_to_review()
   f. Move to next review
   ↓
3. [AFTER ALL PROCESSED]
   "✅ Replied to 5 out of 5 pending reviews. Great work!"
```

### Workflow Logic

- Process reviews one at a time (not all at once)
- Show preview for each review individually
- Wait for approval for each (don't batch-approve)
- Allow user to skip reviews ("skip this one", "next")
- Track progress ("Reply 3 of 5...")

### Response Format (per review)

```
Review 2 of 5

⭐⭐⭐⭐ Sarah Johnson (Jan 19):
"Great service but parking was difficult to find."

Suggested Reply:
"Hi Sarah, thank you for the positive feedback! We're glad you enjoyed our service. We understand parking can be tricky - there's a public lot on Main St just 2 blocks away. We hope to see you again soon!"

Risk: Low (addresses concern, helpful info)

Ready to post? (yes/skip/edit)
```

### Success Criteria

- ✅ Reviews processed in priority order (negative first)
- ✅ Each review gets individual preview and approval
- ✅ User can skip or edit any review
- ✅ Progress tracked and shown
- ✅ Final summary provided

### Rollback Guidance

- If user says "stop" or "cancel" → Pause workflow, resume later
- Already-posted replies can't be undone
- Remaining reviews stay in pending queue

---

## Workflow 9: Create Event Post

**User Intent**: "Announce our upcoming event" or "Create an event post"

**When to Trigger**:

- User mentions event, class, workshop, grand opening
- User wants to promote time-specific happening

### Tool Sequence

```
1. [GATHER EVENT DETAILS]:
   - Event title
   - Start date & time
   - End date & time
   - Event description
   ↓
2. [AGENT GENERATES EVENT POST]
   ↓
3. [PREVIEW PHASE]:
   - Event title
   - Schedule (formatted)
   - Description
   - Call-to-action (if applicable)
   ↓
4. [WAIT FOR APPROVAL]
   ↓
5. create_post(locationId, eventPostData)
   ↓
6. [CONFIRM SUCCESS]
```

### Missing Inputs Handling

**Required fields**:

- Event title (max 58 chars)
- Start date (ISO8601 format)
- End date (ISO8601 format)

**Optional fields**:

- Start time, end time
- Call-to-action URL

**If missing**:

- Ask: "What's the event called? When does it start and end?"

### Preview Format

```
Preview Event Post:
───────────────────────────────────
Event: "Summer Garden Party 🌻"
Schedule: June 15, 2026 at 6:00 PM - 9:00 PM

Description:
"Join us for an evening of music, food, and fun in our outdoor garden! Live jazz band, seasonal cocktails, and light bites. Free admission, all welcome."

Call-to-Action: SIGN_UP
URL: https://example.com/rsvp

Risk: Low (promotional event, clear details)
───────────────────────────────────
Ready to publish? (Say "yes" to confirm)
```

### Success Criteria

- ✅ Event title ≤ 58 characters
- ✅ Start/end dates valid and in future
- ✅ Description compelling and clear
- ✅ Preview shown before publishing
- ✅ User approved
- ✅ Event published to Google

### Rollback Guidance

- If user says "no" → Ask what to change
- Can delete/edit event post after publishing (separate workflow)

---

## Workflow 10: Answer Policy Question (Knowledge Base)

**User Intent**: "What's our refund policy?" or "What are our hours?"

**When to Trigger**:

- User asks about business rules, policies, hours, services, pricing
- Information is stored in Knowledge Base

### Tool Sequence

```
1. search_knowledge_base(query, locationId)
   ↓
2. [AGENT FORMATS ANSWER from KB results]
   ↓
3. [PROVIDE ANSWER + SOURCE]
   "According to your knowledge base..."
```

### Response Format

```
**Refund Policy**:

We offer full refunds within 30 days of purchase with receipt. Items must be in original condition. Store credit available for items without receipt.

For returns outside the 30-day window, we can offer exchanges on a case-by-case basis.

(Source: Knowledge Base - Policies & FAQ)

Need help with anything else?
```

### Success Criteria

- ✅ Relevant KB article found
- ✅ Answer directly addresses user question
- ✅ Source cited (transparency)
- ✅ Formatted clearly

### Rollback Guidance

- Read-only workflow
- If KB doesn't have answer: "I don't have that information in the knowledge base. Would you like to add it?"

---

## Workflow 11: Sync Google Business Data

**User Intent**: "Sync my data" or "Refresh reviews from Google"

**When to Trigger**:

- User wants latest reviews/posts from Google
- Scheduled background sync (if implemented)

### Tool Sequence

```
1. [TRIGGER SYNC via API endpoint]
   POST /api/sync-enhanced
   ↓
2. [SHOW SYNC STATUS]
   "Syncing reviews, posts, and profile data..."
   ↓
3. [SHOW RESULTS]
   "✅ Sync complete: 3 new reviews, 1 new post"
```

### Response Format

```
🔄 Syncing your Google Business Profile...

**Progress**:
- Reviews: Syncing... ✅ (3 new, 2 updated)
- Posts: Syncing... ✅ (1 new)
- Profile: Syncing... ✅ (no changes)
- Media: Syncing... ✅ (0 new)

**Summary**:
✅ Sync completed successfully
- 3 new reviews added
- 2 existing reviews updated
- 1 new post found

Last sync: Just now
Next scheduled sync: In 24 hours

Want to review the new items?
```

### Success Criteria

- ✅ Sync triggered successfully
- ✅ Progress shown (not just silent)
- ✅ Results summarized clearly
- ✅ Errors handled gracefully

### Rollback Guidance

- Sync is additive (doesn't delete local data)
- If sync fails: "Sync failed due to [reason]. Trying again..."

---

## Workflow 12: Generate Post Suggestions

**User Intent**: "Give me post ideas" or "What should I post about?"

**When to Trigger**:

- User asks for content suggestions
- User wants creative ideas for posts

### Tool Sequence

```
1. get_business_insights(locationId)
   ↓
2. analyze_review_patterns(locationId)
   ↓
3. [AGENT GENERATES POST IDEAS based on]:
   - Recent positive feedback themes
   - Upcoming events/seasons
   - Business strengths
   - Current trends
   ↓
4. [PRESENT 3-5 IDEAS]
   ↓
5. [USER PICKS ONE]
   ↓
6. [PROCEED TO WORKFLOW 2: Generate & Publish Post]
```

### Response Format

```
💡 Post Ideas for This Week

Based on your recent reviews and business strengths, here are 5 post ideas:

**1. Customer Appreciation Post** (STANDARD)
"Thank your customers for the amazing feedback you've received about your customer service this month."
Why: 8 recent reviews praised your team

**2. Highlight Special Dish** (STANDARD)
"Feature your wood-fired pizza - it's mentioned in 6 five-star reviews!"
Why: Top-mentioned item in positive reviews

**3. Weekend Special Offer** (OFFER)
"Promote a weekend discount or special menu"
Why: You haven't posted an offer in 3 weeks

**4. Behind-the-Scenes** (STANDARD)
"Show your kitchen team preparing fresh pasta"
Why: Customers love authentic, personal content

**5. Seasonal Update** (STANDARD)
"Announce your spring menu changes"
Why: January is a good time for seasonal updates

Which idea interests you? I can draft the full post for any of these.
```

### Success Criteria

- ✅ Ideas based on real data (not generic)
- ✅ Mix of post types (STANDARD, OFFER, etc.)
- ✅ Clear rationale for each idea
- ✅ User can pick and proceed to full post creation

### Rollback Guidance

- If user doesn't like ideas: "Want me to generate different ideas?"
- User can skip and create custom post instead

---

## Cross-Workflow Patterns

### Pattern 1: Interrupted Workflow Recovery

If user changes topic mid-workflow:

```
Agent: "Previewing reply for John's review. Ready to post?"
User: "Actually, show me my business stats first"
Agent: [Calls get_activity_summary]
       "Here are your stats: ..."
       "Also, I still have that reply draft for John. Want to continue?"
```

### Pattern 2: Multi-Tool Requests

If user asks for multiple things:

```
User: "Show me stats and pending reviews"
Agent: [Calls get_activity_summary AND get_pending_actions in parallel]
       Presents both results clearly
```

### Pattern 3: Approval Timeout

If user doesn't respond to approval request:

```
After 5 minutes of no response:
"I'm still waiting for your confirmation on the reply to John's review.
Type 'yes' to post it, or 'cancel' to discard."

After 24 hours:
"The draft reply has been saved. You can continue anytime by saying 'continue'."
```

### Pattern 4: Error Recovery

If tool fails:

```
Agent: [Tool returns error]
       "I'm having trouble connecting to Google right now.
       Let me try again..." [Retry once]

       [If still fails]
       "The connection issue persists. This might be temporary.
       Would you like me to notify you when it's back, or try something else?"
```

---

## Workflow Priority Matrix

| User Request      | Primary Workflow                              | Fallback Workflow     |
| ----------------- | --------------------------------------------- | --------------------- |
| "Show reviews"    | Workflow 5 (Insights)                         | Workflow 1 context    |
| "Reply to review" | Workflow 1 (Reply)                            | Workflow 8 (Batch)    |
| "Create post"     | Workflow 2 (Post)                             | Workflow 12 (Ideas)   |
| "Update info"     | Workflow 3 (Description) / Workflow 4 (Hours) | Direct update         |
| "What's wrong?"   | Workflow 6 (Alerts)                           | Workflow 5 (Insights) |
| "Find complaints" | Workflow 7 (Search)                           | Workflow 5 (Insights) |
| "Post ideas"      | Workflow 12 (Ideas)                           | Workflow 2 (Post)     |
| "Sync data"       | Workflow 11 (Sync)                            | Manual refresh        |

---

## Testing Checklist

For each workflow, verify:

- [ ] Correct tools called in sequence
- [ ] Missing inputs handled gracefully
- [ ] Preview shown before writes
- [ ] Approval required and enforced
- [ ] Success confirmed clearly
- [ ] Errors handled gracefully
- [ ] Next step suggested
- [ ] User can cancel/edit anytime
