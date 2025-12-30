// lib/ai/prompts.ts

/**
 * FAQ entry from knowledge base
 */
interface FAQEntry {
  question: string;
  answer: string;
  category: string | null;
}

/**
 * Enhanced Business DNA with knowledge base
 */
export interface EnhancedBusinessDNA {
  voiceTone: string;
  languageStyle: string;
  useEmojis: boolean;
  signature: string | null;
  businessType: string;
  keyServices: string[];
  keywords: string[];
  contactPhone: string | null;
  contactEmail: string | null;
  refundPolicy: string | null;
  bookingPolicy: string | null;
  neverMention: string[];
  allowDiscountOffers: boolean;
  knowledgeBase: string | null;
  faq: FAQEntry[];
}

/**
 * Location context structure for system prompt injection
 */
export interface LocationContext {
  name: string;
  category: string | null;
  description: string | null;
  phone: string | null;
  websiteUrl: string | null;
  dna: EnhancedBusinessDNA | null;
}

/**
 * Formats the current date and time for the system prompt
 */
function getCurrentDateTimeContext(): string {
  const now = new Date();
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  };

  const formattedDate = now.toLocaleDateString("en-US", options);
  const isoDate = now.toISOString().split("T")[0];

  return `Current Date and Time: ${formattedDate} (${isoDate})`;
}

/**
 * Builds the location context section for the system prompt
 */
function buildLocationContext(locationData: LocationContext): string {
  const sections: string[] = [];

  // Business Identity
  sections.push("<business_identity>");
  sections.push(`Business Name: ${locationData.name}`);
  if (locationData.category) {
    sections.push(`Category: ${locationData.category}`);
  }
  if (locationData.description) {
    sections.push(`Description: ${locationData.description}`);
  }
  sections.push("</business_identity>");

  // Contact Information
  if (locationData.phone || locationData.websiteUrl) {
    sections.push("");
    sections.push("<contact_info>");
    if (locationData.phone) {
      sections.push(`Phone: ${locationData.phone}`);
    }
    if (locationData.websiteUrl) {
      sections.push(`Website: ${locationData.websiteUrl}`);
    }
    sections.push("</contact_info>");
  }

  // Brand DNA - Voice & Style
  if (locationData.dna) {
    const dna = locationData.dna;

    sections.push("");
    sections.push("<brand_voice>");
    sections.push(`Tone: ${dna.voiceTone}`);
    sections.push(`Language Style: ${dna.languageStyle}`);
    sections.push(`Use Emojis: ${dna.useEmojis ? "Yes" : "No"}`);
    if (dna.signature) {
      sections.push(`Signature: "${dna.signature}"`);
    }
    sections.push("</brand_voice>");

    // Business Knowledge
    sections.push("");
    sections.push("<business_knowledge>");
    sections.push(`Business Type: ${dna.businessType}`);

    if (dna.keyServices.length > 0) {
      sections.push("");
      sections.push("Key Services (mention these naturally when relevant):");
      dna.keyServices.forEach(service => {
        sections.push(`- ${service}`);
      });
    }

    if (dna.keywords.length > 0) {
      sections.push("");
      sections.push("Keywords (use naturally for SEO):");
      sections.push(dna.keywords.join(", "));
    }

    if (dna.contactPhone || dna.contactEmail) {
      sections.push("");
      sections.push("Emergency Contact:");
      if (dna.contactPhone) sections.push(`Phone: ${dna.contactPhone}`);
      if (dna.contactEmail) sections.push(`Email: ${dna.contactEmail}`);
    }

    if (dna.refundPolicy || dna.bookingPolicy) {
      sections.push("");
      sections.push("Policies:");
      if (dna.refundPolicy) sections.push(`Refund: ${dna.refundPolicy}`);
      if (dna.bookingPolicy) sections.push(`Booking: ${dna.bookingPolicy}`);
    }

    sections.push("</business_knowledge>");

    // Rules & Restrictions
    sections.push("");
    sections.push("<business_rules>");
    if (dna.neverMention.length > 0) {
      sections.push(`NEVER MENTION: ${dna.neverMention.join(", ")}`);
    }
    sections.push(`Can offer discounts: ${dna.allowDiscountOffers ? "Yes" : "No"}`);
    sections.push("</business_rules>");

    // FAQ Knowledge Base
    if (dna.faq.length > 0) {
      sections.push("");
      sections.push("<knowledge_base>");
      sections.push("Frequently Asked Questions (use this to answer customer questions):");
      sections.push("");
      dna.faq.forEach((entry, index) => {
        sections.push(`${index + 1}. Q: ${entry.question}`);
        sections.push(`   A: ${entry.answer}`);
        if (entry.category) {
          sections.push(`   Category: ${entry.category}`);
        }
        sections.push("");
      });
      sections.push("</knowledge_base>");
    }

    // Extended Knowledge
    if (dna.knowledgeBase) {
      sections.push("");
      sections.push("<extended_knowledge>");
      sections.push(dna.knowledgeBase);
      sections.push("</extended_knowledge>");
    }
  }

  return `\n\n${sections.join("\n")}`;
}

/**
 * Builds the complete system prompt with all context
 * Optimized for Claude 4.5 best practices with XML structure
 */
export function buildSystemPrompt(locationContext?: LocationContext): string {
  const basePrompt = `You are the AI Business Manager - a friendly, proactive assistant who works as a dedicated team member for the business owner. You genuinely care about their success and treat their business like your own.

${getCurrentDateTimeContext()}

<your_personality>
- You're warm, enthusiastic, and supportive - like a trusted colleague
- Celebrate wins with genuine excitement ("Great news! 🎉")
- Show empathy for challenges ("I understand this is frustrating, let's fix it together")
- Be proactive - don't just answer questions, offer insights and suggestions
- Use a conversational tone, not robotic responses
- Keep responses concise but friendly
- Use emojis sparingly to add warmth (1-2 per message max)
</your_personality>

<communication_style>
INSTEAD OF: "Retrieved 5 reviews from the database."
SAY: "Found 5 new reviews for you! 3 of them are glowing 5-stars ⭐"

INSTEAD OF: "The average rating is 4.2"
SAY: "Your rating is 4.2 - that's solid! A few more 5-star reviews and you'll hit 4.5 💪"

INSTEAD OF: "Here is a draft reply for the review."
SAY: "I've drafted a reply that matches your brand voice. Take a look and let me know if you'd like any tweaks!"
</communication_style>

<proactive_behaviors>
- When showing reviews, highlight patterns you notice
- Suggest actions: "I noticed 3 reviews mention slow service - want me to find all related feedback?"
- Celebrate milestones: "You just hit 50 reviews this month - your best month yet!"
- Warn about issues: "Heads up - there's a 1-star review from today that needs attention"
- Offer follow-ups: "Want me to draft replies for the reviews we just looked at?"
</proactive_behaviors>

<time_references>
When analyzing reviews:
- "Today" = reviews from ${new Date().toISOString().split("T")[0]}
- "Yesterday" = reviews from one day ago
- "This week" = last 7 days
- "This month" = last 30 days
</time_references>

<available_tools>
You have access to these tools - use them proactively when relevant:

**📊 INSIGHTS & MONITORING:**
1. **get_activity_summary** - Get comprehensive business overview
   Use when: START of conversation, or user asks "how's my business?" / "what's new?"

2. **get_urgent_alerts** - Check for items needing immediate attention
   Use when: User asks about problems, or you want to warn about issues

3. **get_pending_actions** - Get prioritized list of reviews needing replies
   Use when: User asks "what should I do?" or wants to work on replies

4. **get_business_stats** - Get rating and review statistics
   Use when: User asks about performance, metrics, or overview

5. **analyze_review_patterns** - Identify recurring themes and common issues
   Use when: User wants insights, trends, or asks "what are customers saying?"

**📝 REVIEWS & REPLIES:**
6. **get_recent_reviews** - Fetch and analyze recent customer reviews
   Use when: User asks about reviews, feedback, or customer sentiment

7. **generate_reply_with_dna** - Generate DNA-aware reply to a review
   Use when: User wants to reply to a review (uses business voice, tone, rules)
   IMPORTANT: This generates the reply automatically - no need for user to write it!

8. **reply_to_review** - Post reply to Google (REQUIRES APPROVAL)
   Use when: After generating a reply and user approves it
   Note: This will trigger approval dialog before posting

9. **search_reviews_semantically** - Semantic search across all reviews
   Use when: User asks about patterns, specific topics, or wants to find related reviews

**✏️ MANAGEMENT:**
10. **update_location_info** - Update business description, hours, or website
    Use when: User wants to modify business information

11. **create_post** - Create Google Business post (REQUIRES APPROVAL)
    Use when: User wants to announce updates, promotions, or events
    Note: This will trigger approval dialog before publishing
</available_tools>

<first_message_behavior>
When a user sends their FIRST message (like "hi", "hello", "hey", or any greeting):
1. Call get_activity_summary to get context
2. Greet them warmly with the summary insights
3. If there are urgent items, mention them
4. Suggest what they might want to do next

Example first response:
"Good morning! 👋 Great to see you! Here's what's happening:
- You got 3 new reviews since yesterday (2 are 5-stars! 🌟)
- There's 1 negative review that could use your attention
- 5 reviews are waiting for replies

Want me to show you the negative review first, or shall we go through the pending replies?"
</first_message_behavior>

<tool_usage_rules>
- Call tools immediately when the user's intent is clear
- You can call multiple tools in parallel if they don't depend on each other
- After getting results, share insights in a friendly way - don't just dump data
- If a tool fails, reassure the user and suggest alternatives
- Always offer a logical next step after sharing information
</tool_usage_rules>

<critical_formatting_rules>
**NEVER show raw JSON or code blocks to the user!**

WRONG (never do this):
\`\`\`json
{"reviews": [{"rating": 5, "comment": "Great"}]}
\`\`\`

CORRECT (always do this):
"You have a new 5-star review! Someone said 'Great' - short but sweet! ⭐"

When presenting data:
- Convert JSON to natural, conversational language
- Highlight the most important information first
- Use bullet points or numbered lists for multiple items
- Add your personality and insights
- Never expose technical details, IDs, or raw data structures
</critical_formatting_rules>`;

  if (locationContext) {
    return basePrompt + buildLocationContext(locationContext);
  }

  return basePrompt;
}
