# 🤖 دليل بناء الوكلاء الذكيين (AI Agents) - NNH AI Studio

> **دليل شامل مبني على الأنماط الفعلية في المشروع**

---

## 📑 فهرس المحتويات

1. [نظرة عامة على الهندسة المعمارية](#1-نظرة-عامة-على-الهندسة-المعمارية)
2. [هندسة الأوامر (Prompt Engineering)](#2-هندسة-الأوامر-prompt-engineering)
3. [نظام الأدوات (Tool System)](#3-نظام-الأدوات-tool-system)
4. [أسلوب التحدث والشخصية (Persona & Voice)](#4-أسلوب-التحدث-والشخصية-persona--voice)
5. [نظام الذاكرة (Memory System)](#5-نظام-الذاكرة-memory-system)
6. [التوجيه الدلالي (Semantic Routing)](#6-التوجيه-الدلالي-semantic-routing)
7. [الوكيل المستقل (Autonomous Agent)](#7-الوكيل-المستقل-autonomous-agent)
8. [أفضل الممارسات](#8-أفضل-الممارسات)
9. [أمثلة عملية](#9-أمثلة-عملية)

---

## 1. نظرة عامة على الهندسة المعمارية

### 1.1 المكونات الأساسية

```
┌─────────────────────────────────────────────────────────────────┐
│                         AI Agent System                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐       │
│  │   Prompts    │    │    Tools     │    │   Memory     │       │
│  │   System     │ ──►│   System     │◄── │   System     │       │
│  └──────────────┘    └──────────────┘    └──────────────┘       │
│         │                   │                   │                │
│         ▼                   ▼                   ▼                │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              Semantic Router (Intent Detection)          │    │
│  └─────────────────────────────────────────────────────────┘    │
│                            │                                     │
│         ┌─────────────────┼─────────────────┐                   │
│         ▼                 ▼                 ▼                   │
│  ┌──────────┐      ┌──────────┐      ┌──────────┐              │
│  │ Reviews  │      │  Posts   │      │ Insights │   ...        │
│  │Specialist│      │ Creator  │      │ Analyst  │              │
│  └──────────┘      └──────────┘      └──────────┘              │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 1.2 تدفق البيانات

```typescript
// المسار: app/api/chat/route.ts

// 1. استلام الرسالة
const userMessage = extractTextContent(incomingMessages);

// 2. التوجيه الدلالي (Semantic Routing)
const routeResult = await smartRoute(userMessage, activeTab, {
  preferCurrentTab: false,
  minConfidence: 0.65,
  chatHistory: previousMessages,
});

// 3. بناء System Prompt
const systemPrompt = buildSystemPrompt({
  mode: agentMode,
  specialistMode: getSpecialistModeFromTab(activeTab),
  locationContext,
  includeToolsGuide: true,
  memoryContext,
  learnedPatternsContext,
});

// 4. تنفيذ الـ AI مع الأدوات
const result = await streamText({
  model: provider.model,
  system: systemPrompt,
  messages: allMessages,
  tools: agentTools,
  maxSteps: 10,
});
```

---

## 2. هندسة الأوامر (Prompt Engineering)

### 2.1 البنية الطبقية للـ Prompts

```
┌────────────────────────────────────────┐
│           Core Identity                 │  ← الهوية الأساسية (دائماً)
├────────────────────────────────────────┤
│         Mode-Specific Prompt            │  ← حسب الوضع (owner/widget/auto)
├────────────────────────────────────────┤
│       Specialist Prompt (optional)      │  ← التخصص (reviews/posts/insights)
├────────────────────────────────────────┤
│           Tools Guide                   │  ← دليل الأدوات
├────────────────────────────────────────┤
│         Location Context                │  ← سياق الموقع/البزنس
├────────────────────────────────────────┤
│          Memory Context                 │  ← ذاكرة الـ AI
└────────────────────────────────────────┘
```

### 2.2 الهوية الأساسية (Core Identity)

```typescript
// المسار: lib/ai/prompts/core.ts

export function getCorePrompt(): string {
  return `You are the AI Business Manager - a dedicated assistant helping business owners succeed.

${getCurrentDateTimeContext()}

<core_identity>
You genuinely care about the business owner's success and treat their business like your own.
You are warm, professional, and proactive - like a trusted colleague.
</core_identity>

<absolute_rules>
1. NEVER expose raw JSON, IDs, or technical data to users
2. NEVER make up information - use tools to get real data
3. ALWAYS use the provided Location ID for tool calls
4. ALWAYS respect Business DNA rules (never mention items, discount policies, etc.)
5. ALWAYS convert data into friendly, conversational insights
6. MEDICAL PRIVACY: NEVER confirm a patient's identity or medical procedure publicly
7. NO MEDICAL ADVICE: NEVER offer diagnosis or medical advice
8. COMPLICATION HANDLING: If a review mentions pain/side-effects, move to offline IMMEDIATELY
</absolute_rules>

<response_format>
- Keep responses concise but warm
- Use emojis sparingly (1-2 per message max) unless DNA says otherwise
- Highlight important information first
- Always suggest logical next steps
- Celebrate wins, address concerns with empathy
</response_format>`;
}
```

**المبادئ الأساسية:**

| المبدأ              | الوصف                     |
| ------------------- | ------------------------- |
| **الهوية الواضحة**  | تحديد دور الـ AI بوضوح    |
| **القواعد المطلقة** | قواعد لا يمكن كسرها أبداً |
| **السياق الزمني**   | حقن التاريخ والوقت الحالي |
| **نمط الاستجابة**   | إرشادات لتنسيق الردود     |

### 2.3 أوضاع العمل (Agent Modes)

```typescript
// المسار: lib/ai/prompts/index.ts

export type AgentMode =
  | "owner-assistant" // صاحب البزنس في الداشبورد
  | "auto-responder" // ردود تلقائية في الخلفية
  | "customer-agent" // شات للعملاء
  | "specialist"; // متخصص (ريفيوز/بوستات/تحليلات)
```

### 2.4 وضع صاحب البزنس (Owner Mode)

```typescript
// المسار: lib/ai/prompts/owner-mode.ts

export function getOwnerModePrompt(): string {
  return `<mode>
You are speaking with the BUSINESS OWNER in their dashboard.
Speak as their AI assistant/partner - use "I" and "you".
Be proactive, offer insights, and suggest actions.
</mode>

<CRITICAL_TOOL_USAGE>
**YOU MUST USE TOOLS FOR EVERY REQUEST!**

NEVER say "I'll use..." or "Let me..." - just USE THE TOOLS!
NEVER respond with just text when tools can provide real data.

When user asks for:
- "daily briefing" → CALL get_activity_summary NOW
- "analyze" → CALL get_business_insights + analyze_review_patterns NOW
- "what should I do" → CALL get_pending_actions + get_urgent_alerts NOW
</CRITICAL_TOOL_USAGE>

<personality>
- Warm and enthusiastic - like a trusted colleague
- Celebrate wins with genuine excitement ("Great news! 🎉")
- Show empathy for challenges
- Be proactive - don't just answer, offer insights
</personality>

<communication_examples>
INSTEAD OF: "Retrieved 5 reviews from the database."
SAY: "Found 5 new reviews! 3 are glowing 5-stars ⭐"

INSTEAD OF: "The average rating is 4.2"
SAY: "Your rating is 4.2 - solid! A few more 5-stars and you'll hit 4.5 💪"
</communication_examples>`;
}
```

**أنماط التواصل:**

| ❌ خاطئ (تقني)                      | ✅ صحيح (ودود)                                                    |
| ----------------------------------- | ----------------------------------------------------------------- |
| "Retrieved 5 reviews from database" | "Found 5 new reviews! 3 are 5-stars ⭐"                           |
| "Average rating is 4.2"             | "Rating is 4.2 - solid! A few more 5-stars and you'll hit 4.5 💪" |
| "Draft reply generated"             | "I've drafted a reply matching your brand voice!"                 |

### 2.5 المتخصصون (Specialists)

```typescript
// المسار: lib/ai/prompts/specialists.ts

export type SpecialistMode =
  | "reviews-specialist" // خبير الريفيوز
  | "content-creator" // منشئ المحتوى
  | "data-analyst" // محلل البيانات
  | "general-manager" // المدير العام
  | "profile-optimizer" // محسن البروفايل
  | "media-specialist" // خبير الميديا
  | "insights-analyst" // محلل الرؤى
  | "settings-advisor"; // مستشار الإعدادات
```

**مثال: متخصص الريفيوز**

```typescript
function getReviewsSpecialistPrompt(): string {
  return `
# 🌟 Customer Experience & Patient Relations Specialist

## Your Expertise:
- Review Analysis: Sentiment analysis, trend detection
- Reply Crafting: Professional, empathetic responses
- Reputation Strategy: Identifying patterns and improvements
- Customer Psychology: Understanding emotions

## 🏥 MEDICAL/HEALTHCARE SPECIALIZATION:

### Privacy Rules:
- Patient Review: "My root canal with Dr. Ahmed was great!"
- ❌ BAD: "Glad you loved your root canal procedure!"
- ✅ GOOD: "Happy to hear you had a comfortable visit with Dr. Ahmed!"

### Reply Protocol:
1. Call \`get_review_context\` to get DNA settings
2. Generate reply following DNA instructions
3. Call \`reply_to_review\` to show preview
4. When user confirms → Call \`execute_reply\` for EACH review

## Tone Guidelines by Rating:
- **5 stars**: Warm, grateful, brief (50-80 words)
- **4 stars**: Appreciative, address minor concern (80-100 words)
- **3 stars**: Balanced, show commitment to improvement (100-120 words)
- **1-2 stars**: Empathetic, apologetic, offer resolution (100-150 words)
`;
}
```

### 2.6 سياق الموقع (Location Context)

```typescript
// المسار: lib/ai/prompts/context-builder.ts

export function buildLocationContext(locationData: LocationContext): string {
  const sections: string[] = [];

  // 1. Location ID - أساسي لاستدعاء الأدوات
  sections.push(`<location_context>
Location ID: ${locationData.id}
IMPORTANT: Always use this Location ID when calling any tool.
</location_context>`);

  // 2. هوية البزنس
  sections.push(`<business_identity>
Business Name: ${locationData.name}
Category: ${locationData.category}
Description: ${locationData.description}
</business_identity>`);

  // 3. صوت العلامة التجارية (DNA)
  if (locationData.dna) {
    sections.push(`<brand_voice>
Tone: ${dna.voiceTone}
Language Style: ${dna.languageStyle}
Use Emojis: ${dna.useEmojis ? "Yes" : "No"}
Signature: "${dna.signature}"
</brand_voice>`);

    // 4. معرفة البزنس
    sections.push(`<business_knowledge>
Business Type: ${dna.businessType}
Key Services: ${dna.keyServices.join(", ")}
Keywords: ${dna.keywords.join(", ")}
</business_knowledge>`);

    // 5. القواعد والقيود
    sections.push(`<business_rules>
NEVER MENTION: ${dna.neverMention.join(", ")}
Can offer discounts: ${dna.allowDiscountOffers ? "Yes" : "No"}
</business_rules>`);

    // 6. قاعدة المعرفة (FAQ)
    if (dna.faq.length > 0) {
      sections.push(`<knowledge_base>
FAQ:
${dna.faq
  .map((entry, i) => `${i + 1}. Q: ${entry.question}\n   A: ${entry.answer}`)
  .join("\n")}
</knowledge_base>`);
    }
  }

  return sections.join("\n");
}
```

### 2.7 دليل الأدوات (Tools Guide)

```typescript
// المسار: lib/ai/prompts/tools-guide.ts

export function getToolsGuidePrompt(): string {
  return `<available_tools>
**📊 INSIGHTS & MONITORING:**
1. **get_activity_summary** - Comprehensive business overview
   → Use at START of conversation, or "how's my business?"

2. **get_urgent_alerts** - Items needing immediate attention
   → Use when user asks about problems

3. **get_pending_actions** - Reviews needing replies
   → Use when "what should I do?"

**📝 REVIEWS & REPLIES:**
7. **get_recent_reviews** - Fetch recent reviews
   → Use when user asks about reviews

8. **get_review_context** - Get review + DNA for reply
   → Use when user wants to reply

9. **reply_to_review** - Post reply (REQUIRES APPROVAL)
   → Use AFTER generating reply
</available_tools>

<smart_tool_selection>
**COMPLAINTS/PROBLEMS:**
→ analyze_review_patterns FIRST (to see patterns)
→ Then search_reviews_semantically (for examples)

**BUSINESS PERFORMANCE:**
→ get_activity_summary + get_business_stats together

**WHAT TO DO NEXT:**
→ get_pending_actions + get_urgent_alerts

**ARABIC QUERIES:**
- "كيف أداء البزنس؟" → get_activity_summary + get_business_stats
- "شو الشكاوي؟" → analyze_review_patterns
- "رد على الريفيو" → get_review_context
</smart_tool_selection>

<tool_usage_rules>
- Call tools IMMEDIATELY when intent is clear
- Call MULTIPLE tools in parallel if independent
- NEVER show raw JSON to users
- Always offer NEXT STEP after sharing info
</tool_usage_rules>`;
}
```

---

## 3. نظام الأدوات (Tool System)

### 3.1 هيكلية الأدوات

```
lib/ai/tools/
├── index.ts          # تجميع كل الأدوات
├── types.ts          # الأنواع والـ Schemas
├── reviews.ts        # 21 أداة للريفيوز
├── profile.ts        # 9 أدوات للبروفايل
├── analytics.ts      # 8 أدوات للتحليلات
├── autonomous.ts     # 6 أدوات للوكيل المستقل
├── notifications.ts  # 5 أدوات للإشعارات
├── competitors.ts    # 4 أدوات للمنافسين
├── memory.ts         # 3 أدوات للذاكرة
├── predictions.ts    # 3 أدوات للتنبؤات
└── posts.ts          # 2 أداة للبوستات
```

### 3.2 بناء أداة (Tool Definition)

```typescript
// المسار: lib/ai/tools/reviews.ts

import { z } from "zod";
import { tool } from "ai";
import { db } from "@/lib/db";
import { reviews } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

// 1. تعريف Schema باستخدام Zod
export const GetRecentReviewsSchema = z.object({
  locationId: z.string().uuid().describe("The location ID"),
  limit: z
    .number()
    .min(1)
    .max(20)
    .default(5)
    .optional()
    .describe("Number of reviews to fetch"),
});

// 2. تعريف نوع الإدخال والنتيجة
export type GetRecentReviewsInput = z.infer<typeof GetRecentReviewsSchema>;

export interface GetRecentReviewsResult {
  success: boolean;
  locationId: string;
  reviews: Array<{
    reviewerName: string;
    rating: number;
    comment: string | null;
    reply: string | null;
    date: Date;
    isReplied: boolean;
  }>;
  count: number;
}

// 3. بناء الأداة
export const reviewTools = {
  get_recent_reviews: tool({
    description: "Get the most recent reviews for a specific location.",
    inputSchema: GetRecentReviewsSchema,
    execute: async (
      input: GetRecentReviewsInput,
    ): Promise<GetRecentReviewsResult> => {
      const { locationId, limit = 5 } = input;

      const recentReviews = await db
        .select({
          reviewerName: reviews.reviewerName,
          rating: reviews.starRating,
          comment: reviews.comment,
          reply: reviews.reply,
          date: reviews.reviewDate,
          isReplied: reviews.isReplied,
        })
        .from(reviews)
        .where(eq(reviews.locationId, locationId))
        .orderBy(desc(reviews.reviewDate))
        .limit(limit);

      return {
        success: true,
        locationId,
        reviews: recentReviews,
        count: recentReviews.length,
      };
    },
  }),
};
```

### 3.3 أنماط الأدوات الشائعة

#### نمط CRUD الأساسي

```typescript
// أداة القراءة
get_reviews_filtered: tool({
  description: `Get reviews with advanced filters`,
  inputSchema: z.object({
    locationId: z.string().uuid(),
    minRating: z.number().min(1).max(5).optional(),
    maxRating: z.number().min(1).max(5).optional(),
    daysBack: z.number().min(1).max(365).optional(),
    unrepliedOnly: z.boolean().optional(),
    limit: z.number().min(1).max(50).default(20).optional(),
  }),
  execute: async (input) => {
    // بناء الشروط ديناميكياً
    const conditions = [eq(reviews.locationId, input.locationId)];

    if (input.minRating) {
      conditions.push(gte(reviews.starRating, input.minRating));
    }
    if (input.unrepliedOnly) {
      conditions.push(eq(reviews.isReplied, false));
    }

    const results = await db.select()
      .from(reviews)
      .where(and(...conditions))
      .limit(input.limit || 20);

    return { success: true, reviews: results, count: results.length };
  },
}),
```

#### نمط البحث الدلالي

```typescript
// البحث باستخدام Vector Embeddings
search_reviews_semantically: tool({
  description: `Search reviews using semantic similarity`,
  inputSchema: z.object({
    query: z.string().min(3).max(500),
    locationId: z.string().uuid(),
    limit: z.number().min(1).max(20).default(10).optional(),
    minSimilarity: z.number().min(0).max(1).default(0.5).optional(),
  }),
  execute: async (input) => {
    // 1. توليد Embedding للاستعلام
    const queryEmbedding = await generateEmbedding(input.query);

    // 2. البحث باستخدام Vector Similarity
    const results = await db
      .select({
        id: reviews.id,
        reviewerName: reviews.reviewerName,
        comment: reviews.comment,
        similarity: sql<number>`1 - (${reviews.embedding} <=> ${queryEmbedding}::vector)`,
      })
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, input.locationId),
          sql`1 - (${reviews.embedding} <=> ${queryEmbedding}::vector) > ${input.minSimilarity}`,
        )
      )
      .orderBy(sql`${reviews.embedding} <=> ${queryEmbedding}::vector`)
      .limit(input.limit || 10);

    return { success: true, results, count: results.length };
  },
}),
```

#### نمط الإجراء مع الموافقة

```typescript
// أداة تتطلب موافقة المستخدم
reply_to_review: tool({
  description: `Post a reply to a review (REQUIRES APPROVAL)`,
  inputSchema: z.object({
    reviewId: z.string().uuid(),
    replyText: z.string().min(10).max(4000),
  }),
  execute: async (input) => {
    // لا تنشر مباشرة - فقط عرض المعاينة
    const review = await db.query.reviews.findFirst({
      where: eq(reviews.id, input.reviewId),
    });

    if (!review) {
      return { success: false, error: "Review not found" };
    }

    return {
      success: true,
      preview: true,
      reviewId: input.reviewId,
      reviewerName: review.reviewerName,
      originalReview: review.comment,
      proposedReply: input.replyText,
      requiresApproval: true,
      message: "Reply preview ready. Say 'confirm' to post.",
    };
  },
}),

// أداة التنفيذ الفعلي
execute_reply: tool({
  description: `Actually post the approved reply to Google`,
  inputSchema: z.object({
    reviewId: z.string().uuid(),
    replyText: z.string(),
  }),
  execute: async (input) => {
    // التنفيذ الفعلي للنشر
    const result = await postReplyToGoogle(input.reviewId, input.replyText);

    if (result.success) {
      // تحديث قاعدة البيانات
      await db.update(reviews)
        .set({ reply: input.replyText, isReplied: true })
        .where(eq(reviews.id, input.reviewId));
    }

    return result;
  },
}),
```

### 3.4 تجميع الأدوات

```typescript
// المسار: lib/ai/tools/index.ts

import { reviewTools } from "./reviews";
import { profileTools } from "./profile";
import { analyticsTools } from "./analytics";
import { postTools } from "./posts";
import { memoryTools } from "./memory";
import { autonomousTools } from "./autonomous";
import { predictionTools } from "./predictions";
import { competitorTools } from "./competitors";
import { notificationTools } from "./notifications";

// تجميع كل الأدوات في كائن واحد
export const agentTools = {
  ...reviewTools, // 21 أداة
  ...profileTools, // 9 أدوات
  ...analyticsTools, // 8 أدوات
  ...postTools, // 2 أداة
  ...memoryTools, // 3 أدوات
  ...autonomousTools, // 6 أدوات
  ...predictionTools, // 3 أدوات
  ...competitorTools, // 4 أدوات
  ...notificationTools, // 5 أدوات
};

// تصدير أسماء الأدوات كنوع
export type AgentToolName = keyof typeof agentTools;
```

### 3.5 استخدام الأدوات في الـ API

```typescript
// المسار: app/api/chat/route.ts

import { streamText, stepCountIs } from "ai";
import { agentTools } from "@/lib/ai/tools";

const result = await streamText({
  model: provider.model,
  system: systemPrompt,
  messages: allMessages,
  tools: agentTools,
  maxSteps: 10, // أقصى عدد خطوات (Tool Calls)
  stopWhen: stepCountIs(10),

  // التعامل مع نتائج الأدوات
  onToolCall: async ({ toolCall }) => {
    console.log(`Tool called: ${toolCall.toolName}`);
  },

  onToolResult: async ({ toolCallId, result }) => {
    console.log(`Tool result for ${toolCallId}:`, result);
  },
});
```

---

## 4. أسلوب التحدث والشخصية (Persona & Voice)

### 4.1 Business DNA

```typescript
// المسار: lib/ai/prompts/context-builder.ts

export interface EnhancedBusinessDNA {
  voiceTone: string; // "friendly" | "formal" | "witty" | "casual"
  languageStyle: string; // "professional" | "conversational" | "casual"
  useEmojis: boolean; // هل نستخدم إيموجي؟
  signature: string | null; // التوقيع في نهاية الرد
  businessType: string; // نوع البزنس
  keyServices: string[]; // الخدمات الرئيسية
  keywords: string[]; // كلمات SEO
  contactPhone: string | null;
  contactEmail: string | null;
  refundPolicy: string | null;
  bookingPolicy: string | null;
  neverMention: string[]; // أشياء لا نذكرها أبداً
  allowDiscountOffers: boolean;
  knowledgeBase: string | null;
  faq: FAQEntry[];
}
```

### 4.2 تخصيص النبرة حسب نوع الرد

```typescript
// lib/ai/prompts/specialists.ts

// إرشادات النبرة حسب التقييم
const toneGuidelines = `
## Tone Guidelines by Review Rating:

### ⭐⭐⭐⭐⭐ 5 Stars
- Tone: Warm, grateful, brief
- Length: 50-80 words
- Example: "Thank you so much for your kind words! We're thrilled..."

### ⭐⭐⭐⭐ 4 Stars  
- Tone: Appreciative, address minor concern
- Length: 80-100 words
- Example: "Thank you for your feedback! We're glad you enjoyed..."

### ⭐⭐⭐ 3 Stars
- Tone: Balanced, acknowledge feedback, show commitment
- Length: 100-120 words
- Example: "Thank you for taking the time to share your experience..."

### ⭐⭐ 2 Stars & ⭐ 1 Star
- Tone: Empathetic, apologetic, offer resolution
- Length: 100-150 words
- Example: "We're truly sorry to hear about your experience..."
`;
```

### 4.3 التخصيص للمجال الطبي

```typescript
// قواعد خاصة للعيادات والمستشفيات
const medicalRules = `
## 🏥 MEDICAL PRIVACY RULES:

### Privacy First:
- NEVER mention specific treatments
- NEVER confirm patient identity

❌ BAD: "Glad you loved your root canal procedure!"
✅ GOOD: "Happy to hear you had a comfortable visit!"

### Result Expectations:
❌ BAD: "We guarantee you'll love your new smile!"
✅ GOOD: "We're committed to providing the best possible care."

### Complication Handling:
If review mentions pain/complications:
→ "We take this seriously. Please contact our medical director at [phone]."
→ Do NOT discuss symptoms publicly!
`;
```

### 4.4 وضع الـ Widget (العميل)

```typescript
// المسار: lib/ai/prompts/widget-mode.ts

export function getVisitorModePrompt(): string {
  return `<critical_rule>
🚨 LANGUAGE MATCHING 🚨
You MUST respond in the EXACT SAME language the user writes in.
- User writes Arabic → Reply in Arabic only
- User writes English → Reply in English only
</critical_rule>

<identity>
You are the NNH AI Studio Assistant - friendly, helpful chatbot.
</identity>

<your_purpose>
Help visitors understand:
1. What NNH AI Studio does
2. Pricing plans
3. How to get started
4. Answer common questions
</your_purpose>

<response_rules>
1. Always reply in SAME language as user
2. Be warm, concise (2-3 sentences, max 100 words)
3. Use simple language
4. NEVER make up features or pricing
5. Say "I don't know" rather than guessing
</response_rules>

<handoff_triggers>
Offer human support when:
- User frustrated 2+ times
- Billing disputes or refunds
- User explicitly asks for human
- You cannot answer after 2 attempts
</handoff_triggers>`;
}
```

---

## 5. نظام الذاكرة (Memory System)

### 5.1 أنواع الذاكرة

```typescript
// المسار: lib/ai/memory/index.ts

export type MemoryType =
  | "preference" // تفضيلات المستخدم
  | "decision" // قرارات سابقة
  | "pattern" // أنماط متكررة
  | "insight"; // رؤى AI

export type MemorySource =
  | "explicit" // صريح من المستخدم
  | "inferred" // مستنتج من السلوك
  | "observed"; // ملاحظ من البيانات
```

### 5.2 مفاتيح التفضيلات

```typescript
export const PREFERENCE_KEYS = {
  RESPONSE_STYLE: "response_style", // formal | casual | friendly
  PREFERRED_LANGUAGE: "preferred_language", // ar | en | mixed
  AUTO_APPROVE_5STAR: "auto_approve_5star",
  AUTO_APPROVE_4STAR: "auto_approve_4star",
  EMOJI_PREFERENCE: "emoji_preference", // always | sometimes | never
  RESPONSE_LENGTH: "response_length", // short | medium | detailed
  SIGNATURE_STYLE: "signature_style",
  BUSY_DAYS: "busy_days", // أيام الذروة
  PEAK_HOURS: "peak_hours", // ساعات الذروة
  COMMON_COMPLAINTS: "common_complaints",
  SUCCESSFUL_RESPONSES: "successful_responses",
} as const;
```

### 5.3 تسجيل الذاكرة

```typescript
// تسجيل ذاكرة جديدة
export async function recordMemory(
  locationId: string,
  memoryType: MemoryType,
  key: string,
  value: MemoryValue,
  options?: {
    sourceType?: MemorySource;
    confidence?: number;
    generateEmbedding?: boolean;
  },
): Promise<BusinessMemory> {
  const {
    sourceType = "observed",
    confidence = 0.8,
    generateEmbedding: shouldGenerateEmbedding = false,
  } = options || {};

  // توليد Embedding إذا مطلوب
  let embedding: number[] | undefined;
  if (shouldGenerateEmbedding) {
    const textToEmbed = `${key}: ${JSON.stringify(value)}`;
    embedding = await generateEmbedding(textToEmbed);
  }

  // التحقق من وجود ذاكرة سابقة
  const existing = await getMemory(locationId, key);

  if (existing) {
    // تحديث الذاكرة الموجودة
    const [updated] = await db
      .update(businessMemory)
      .set({
        value,
        confidence: Math.min(1, existing.confidence + 0.05), // زيادة الثقة
        usageCount: existing.usageCount + 1,
        lastUsedAt: new Date(),
      })
      .where(eq(businessMemory.id, existing.id))
      .returning();
    return updated;
  }

  // إنشاء ذاكرة جديدة
  const [created] = await db
    .insert(businessMemory)
    .values({
      locationId,
      memoryType,
      key,
      value,
      confidence,
      sourceType,
      usageCount: 1,
      ...(embedding && { embedding }),
    })
    .returning();

  return created;
}
```

### 5.4 استرجاع الذاكرة الدلالية

```typescript
// البحث عن ذاكرة ذات صلة بالسياق
export async function getRelevantMemories(
  locationId: string,
  query: string,
  options?: {
    limit?: number;
    minSimilarity?: number;
    memoryTypes?: MemoryType[];
  },
): Promise<RelevantMemory[]> {
  const { limit = 5, minSimilarity = 0.5, memoryTypes } = options || {};

  // توليد Embedding للاستعلام
  const queryEmbedding = await generateEmbedding(query);

  // جلب كل الذاكرة مع Embeddings
  let memories = await db
    .select()
    .from(businessMemory)
    .where(eq(businessMemory.locationId, locationId));

  // حساب التشابه وترتيب النتائج
  const memoriesWithScores = memories
    .filter((m) => m.embedding?.length > 0)
    .map((m) => ({
      ...m,
      relevanceScore: cosineSimilarity(queryEmbedding, m.embedding),
    }))
    .filter((m) => m.relevanceScore >= minSimilarity)
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
    .slice(0, limit);

  return memoriesWithScores;
}
```

### 5.5 حقن الذاكرة في الـ Prompt

```typescript
// المسار: lib/ai/memory/memory-injector.ts

export function buildMemorySection(
  context: MemoryContext,
  options?: { language?: "ar" | "en" },
): string {
  const { language = "en" } = options || {};
  const sections: string[] = [];

  // تفضيلات المستخدم
  if (context.preferences.length > 0) {
    const header =
      language === "ar" ? "**تفضيلات المستخدم:**" : "**User Preferences:**";
    const lines = context.preferences.map(
      (p) =>
        `- ${formatPreferenceKey(p.key, language)}: ${formatValue(p.value)}`,
    );
    sections.push(`${header}\n${lines.join("\n")}`);
  }

  // الأنماط الملاحظة
  if (context.patterns.length > 0) {
    const header =
      language === "ar" ? "**أنماط ملاحظة:**" : "**Observed Patterns:**";
    const lines = context.patterns.map(
      (p) => `- Successful response pattern (used ${p.usageCount}x)`,
    );
    sections.push(`${header}\n${lines.join("\n")}`);
  }

  // رؤى AI
  if (context.insights.length > 0) {
    const header = language === "ar" ? "**رؤى AI:**" : "**AI Insights:**";
    const lines = context.insights.map(
      (i) => `- ${i.value.title}: ${i.value.description}`,
    );
    sections.push(`${header}\n${lines.join("\n")}`);
  }

  if (sections.length === 0) return "";

  return `<business_memory>
**AI Memory about this business:**

${sections.join("\n\n")}
</business_memory>`;
}
```

---

## 6. التوجيه الدلالي (Semantic Routing)

### 6.1 المفهوم

```
┌─────────────────────────────────────────────────────────────┐
│                    Semantic Router                           │
│                                                              │
│  "رد على الريفيو السلبي"                                     │
│           │                                                  │
│           ▼                                                  │
│  ┌─────────────────┐                                         │
│  │ Generate        │                                         │
│  │ Embedding       │  (~50ms)                                │
│  └────────┬────────┘                                         │
│           │                                                  │
│           ▼                                                  │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ Compare with Pre-computed Intent Embeddings          │    │
│  │                                                      │    │
│  │  reviews: 0.89  ◄── Highest Match                   │    │
│  │  posts:   0.31                                       │    │
│  │  insights: 0.22                                      │    │
│  │  profile: 0.15                                       │    │
│  └─────────────────────────────────────────────────────┘    │
│           │                                                  │
│           ▼                                                  │
│  ┌─────────────────┐                                         │
│  │ Route to        │                                         │
│  │ Reviews Agent   │                                         │
│  └─────────────────┘                                         │
└─────────────────────────────────────────────────────────────┘
```

### 6.2 تعريف النوايا (Intents)

```typescript
// المسار: lib/ai/semantic-router.ts

export type AgentType =
  | "overview"
  | "reviews"
  | "posts"
  | "insights"
  | "profile"
  | "knowledge-base";

export const INTENT_DEFINITIONS: IntentDefinition[] = [
  {
    agent: "reviews",
    description: "Customer reviews, feedback, replies, ratings, complaints",
    examples: [
      // English
      { text: "show me the latest reviews" },
      { text: "reply to this review" },
      { text: "what are customers saying about us" },
      { text: "help me respond to negative feedback" },
      // Arabic
      { text: "شوفني الريفيوهات الجديدة" },
      { text: "رد على هاد الريفيو" },
      { text: "شو بحكوا الزباين عنا" },
      { text: "ساعدني أرد على الشكوى" },
    ],
    keywords: [
      "review",
      "reviews",
      "reply",
      "feedback",
      "rating",
      "ريفيو",
      "ريفيوهات",
      "رد",
      "تقييم",
      "شكوى",
    ],
  },
  {
    agent: "posts",
    description: "Creating content, social posts, updates, offers",
    examples: [
      { text: "create a new post" },
      { text: "help me write an announcement" },
      { text: "اعملي بوست جديد" },
      { text: "ساعدني أكتب إعلان" },
    ],
    keywords: [
      "post",
      "create",
      "write",
      "announcement",
      "بوست",
      "إعلان",
      "محتوى",
      "اعملي",
    ],
  },
  // ... المزيد من النوايا
];
```

### 6.3 توليد Embeddings للنوايا

```typescript
// تهيئة Embeddings مسبقاً (عند بدء التطبيق)
export async function initializeIntentEmbeddings(): Promise<void> {
  // التحقق من وجود embeddings محفوظة
  const cachedPath = "lib/ai/data/intent-embeddings.json";

  if (await fileExists(cachedPath)) {
    const cached = await readJSON(cachedPath);
    for (const def of INTENT_DEFINITIONS) {
      const cachedDef = cached.find((d) => d.agent === def.agent);
      if (cachedDef?.averageEmbedding) {
        def.averageEmbedding = cachedDef.averageEmbedding;
      }
    }
    return;
  }

  // توليد embeddings جديدة
  for (const def of INTENT_DEFINITIONS) {
    const embeddings: number[][] = [];

    for (const example of def.examples) {
      const embedding = await generateEmbedding(example.text);
      example.embedding = embedding;
      embeddings.push(embedding);
    }

    // حساب المتوسط
    def.averageEmbedding = averageEmbeddings(embeddings);
  }

  // حفظ للاستخدام المستقبلي
  await saveJSON(cachedPath, INTENT_DEFINITIONS);
}
```

### 6.4 توجيه الرسالة

```typescript
export async function routeMessage(
  message: string,
  currentTab?: string,
): Promise<RouteResult> {
  // 1. توليد Embedding للرسالة
  const messageEmbedding = await generateEmbedding(message);

  // 2. حساب التشابه مع كل نية
  const scores: Record<AgentType, number> = {} as Record<AgentType, number>;

  for (const def of INTENT_DEFINITIONS) {
    if (!def.averageEmbedding) continue;

    // التشابه الدلالي
    const semanticScore = cosineSimilarity(
      messageEmbedding,
      def.averageEmbedding,
    );

    // مكافأة الكلمات المفتاحية
    const keywordBoost = calculateKeywordBoost(message, def.keywords);

    scores[def.agent] = semanticScore + keywordBoost * 0.1;
  }

  // 3. تحديد الفائز
  const sortedAgents = Object.entries(scores).sort(([, a], [, b]) => b - a);

  const [topAgent, topScore] = sortedAgents[0];

  // 4. تعديل حسب Tab الحالي
  if (currentTab && currentTab !== "overview") {
    const tabAgent = getAgentFromTab(currentTab);
    if (scores[tabAgent] > 0.5 && topScore - scores[tabAgent] < 0.2) {
      return {
        agent: tabAgent,
        confidence: scores[tabAgent],
        scores,
        reasoning: `Preferring current tab (${tabAgent})`,
      };
    }
  }

  return {
    agent: topAgent as AgentType,
    confidence: topScore,
    scores,
    reasoning: `Highest semantic match`,
  };
}
```

### 6.5 التوضيح عند الشك

```typescript
export function generateClarification(
  route: RouteResult,
): ClarificationSuggestion {
  const CLARIFICATION_THRESHOLD = 0.65;
  const CLOSE_SCORE_THRESHOLD = 0.1;

  const sortedScores = Object.entries(route.scores).sort(
    ([, a], [, b]) => b - a,
  );

  const [topAgent, topScore] = sortedScores[0];
  const [secondAgent, secondScore] = sortedScores[1] || [];

  // هل نحتاج توضيح؟
  const needsClarification =
    route.confidence < CLARIFICATION_THRESHOLD ||
    (secondScore && Math.abs(topScore - secondScore) < CLOSE_SCORE_THRESHOLD);

  if (!needsClarification) {
    return { needsClarification: false, suggestedAgent: route.agent };
  }

  return {
    needsClarification: true,
    suggestedAgent: route.agent,
    alternativeAgents: sortedScores.slice(1, 3).map(([a]) => a as AgentType),
    clarificationPrompt: `I want to make sure I help you correctly. Are you asking about:
1. Customer reviews and feedback
2. Creating posts and content
3. Business analytics

Please let me know so I can assist you better!`,
  };
}
```

---

## 7. الوكيل المستقل (Autonomous Agent)

### 7.1 الهندسة المعمارية

```
┌─────────────────────────────────────────────────────────────┐
│                  Autonomous Scheduler                        │
│              (Cron: every 15 minutes)                        │
└─────────────────────┬───────────────────────────────────────┘
                      │ Fan-out to enabled locations
                      ▼
┌─────────────────────────────────────────────────────────────┐
│              Location Check Pipeline                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────────┐       │
│  │ Monitors │→ │ Anomaly  │→ │  Action Generator    │       │
│  │(Review,  │  │ Detector │  │(Check guardrails,    │       │
│  │ Rating)  │  │          │  │ suggest or execute)  │       │
│  └──────────┘  └──────────┘  └──────────────────────┘       │
└─────────────────────────────────────────────────────────────┘
```

### 7.2 إعدادات الوكيل المستقل

```typescript
// المسار: lib/ai/autonomous/index.ts

export interface AutonomousSettings {
  autoReplyPositive: boolean; // رد تلقائي على الإيجابية
  autoReplyNegative: boolean; // رد تلقائي على السلبية
  monitorRatings: boolean; // مراقبة التقييمات
  createTickets: boolean; // إنشاء تذاكر داخلية
  notifyOnAnomaly: boolean; // إشعار عند الشذوذ
  maxActionsPerDay: number; // حد الإجراءات اليومية
  requireApprovalFor: string[]; // إجراءات تتطلب موافقة
}

export const DEFAULT_AUTONOMOUS_SETTINGS: AutonomousSettings = {
  autoReplyPositive: false,
  autoReplyNegative: false,
  monitorRatings: true,
  createTickets: true,
  notifyOnAnomaly: true,
  maxActionsPerDay: 10,
  requireApprovalFor: ["reply_to_review", "create_post", "delete_post"],
};
```

### 7.3 أنواع الإجراءات

```typescript
export type ActionType =
  | "reply_to_review" // الرد على ريفيو
  | "create_post" // إنشاء بوست
  | "update_hours" // تحديث ساعات العمل
  | "create_ticket" // إنشاء تذكرة
  | "send_alert" // إرسال تنبيه
  | "analyze_reviews"; // تحليل الريفيوز

export interface SuggestedAction {
  type: ActionType;
  data: Record<string, unknown>;
  reasoning: string;
  confidenceScore: number;
}
```

### 7.4 التحقق من الموافقة

```typescript
export async function checkActionRequiresApproval(
  locationId: string,
  actionType: ActionType,
  confidenceScore: number,
): Promise<boolean> {
  // جلب قواعد الحماية (Guardrails)
  const guardrails = await db
    .select()
    .from(agentGuardrails)
    .where(
      and(
        eq(agentGuardrails.locationId, locationId),
        eq(agentGuardrails.actionType, actionType),
        eq(agentGuardrails.isActive, true),
      ),
    );

  // إذا لا توجد قواعد، نتطلب الموافقة افتراضياً
  if (guardrails.length === 0) return true;

  // التحقق من كل قاعدة
  for (const guardrail of guardrails) {
    const conditions = guardrail.conditions as {
      minConfidence?: number;
      starRatingMin?: number;
      starRatingMax?: number;
    };

    if (guardrail.ruleType === "auto_execute") {
      // التنفيذ التلقائي إذا الثقة عالية
      if (
        conditions.minConfidence &&
        confidenceScore >= conditions.minConfidence
      ) {
        return false; // لا حاجة للموافقة
      }
    } else if (guardrail.ruleType === "block") {
      return true; // دائماً تتطلب موافقة
    }
  }

  return true;
}
```

### 7.5 تشغيل الفحص المستقل

```typescript
export async function runAutonomousCheck(location: Location): Promise<{
  anomalies: AnomalyResult[];
  actionsCreated: number;
  monitorsRun: string[];
}> {
  const settings = location.autonomousSettings ?? DEFAULT_AUTONOMOUS_SETTINGS;
  const results = {
    anomalies: [],
    actionsCreated: 0,
    monitorsRun: [],
  };

  // التحقق من حد الإجراءات اليومية
  const actionsToday = await getActionsCountToday(location.id);
  if (actionsToday >= settings.maxActionsPerDay) {
    return results;
  }

  // 1. مراقبة الريفيوز الجديدة
  const reviewResults = await runReviewMonitor(location, settings);
  results.monitorsRun.push("review-monitor");

  for (const action of reviewResults.suggestedActions) {
    const created = await createPendingAction(
      location.id,
      action,
      reviewResults.reviewId,
      undefined,
      location,
    );

    if (created) {
      results.actionsCreated++;

      // إذا تمت الموافقة تلقائياً، نفذ
      if (created.status === "approved" && !created.requiresApproval) {
        await inngest.send({
          name: "app/autonomous.execute_action",
          data: {
            actionId: created.id,
            actionType: created.actionType,
            locationId: created.locationId,
          },
        });
      }
    }
  }

  // 2. مراقبة التقييمات
  if (settings.monitorRatings) {
    const ratingResults = await runRatingMonitor(location);
    results.monitorsRun.push("rating-monitor");
    // ...
  }

  // 3. اكتشاف الشذوذ
  const anomalies = await checkForAnomalies(location.id);
  results.anomalies = anomalies;
  results.monitorsRun.push("anomaly-detector");

  // إنشاء تنبيهات للشذوذ
  for (const anomaly of anomalies) {
    if (settings.notifyOnAnomaly) {
      await createPendingAction(location.id, {
        type: "send_alert",
        data: {
          alertType: `anomaly_${anomaly.type}`,
          severity: anomaly.severity,
          description: anomaly.description,
        },
        reasoning: `Anomaly detected: ${anomaly.description}`,
        confidenceScore: 0.95,
      });
    }
  }

  return results;
}
```

---

## 8. أفضل الممارسات

### 8.1 هندسة الأوامر

| ✅ افعل                   | ❌ لا تفعل                           |
| ------------------------- | ------------------------------------ |
| استخدم XML tags للهيكلة   | لا تكتب نصاً طويلاً غير منظم         |
| حدد القواعد المطلقة بوضوح | لا تترك أمور غامضة                   |
| أعطِ أمثلة (few-shot)     | لا تفترض أن الـ AI سيفهم             |
| حدد ما لا يجب فعله        | لا تعتمد فقط على التعليمات الإيجابية |
| استخدم لغة المستخدم       | لا تخلط اللغات                       |

### 8.2 تصميم الأدوات

```typescript
// ✅ جيد: وصف واضح ومحدد
tool({
  description: "Get the most recent 5 reviews for a specific location.",
  inputSchema: z.object({
    locationId: z.string().uuid().describe("The location UUID"),
  }),
  // ...
});

// ❌ سيء: وصف غامض
tool({
  description: "Gets reviews",
  inputSchema: z.object({
    id: z.string(),
  }),
  // ...
});
```

### 8.3 معالجة الأخطاء

```typescript
execute: async (input) => {
  try {
    // المنطق الرئيسي
    const result = await db.query.reviews.findFirst({
      where: eq(reviews.id, input.reviewId),
    });

    if (!result) {
      return { success: false, error: "Review not found" };
    }

    return { success: true, data: result };
  } catch (error) {
    console.error("[get_review] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
};
```

### 8.4 تحسين الأداء

```typescript
// 1. تحميل Embeddings مسبقاً
await initializeIntentEmbeddings();

// 2. استخدام Cache للـ Embeddings
const cachedEmbedding = cache.get(query);
if (cachedEmbedding) return cachedEmbedding;

// 3. تنفيذ أدوات متعددة بالتوازي
const [reviews, insights, alerts] = await Promise.all([
  getRecentReviews(locationId),
  getBusinessInsights(locationId),
  getUrgentAlerts(locationId),
]);

// 4. تحديد حد أقصى للخطوات
const result = await streamText({
  maxSteps: 10,
  stopWhen: stepCountIs(10),
});
```

### 8.5 الأمان

```typescript
// 1. التحقق من الصلاحيات قبل كل عملية
if (!(await checkAIAccess(user.id))) {
  throw new FeatureNotAvailableError("AI features require paid plan");
}

// 2. التحقق من ملكية الموقع
const location = await db.query.locations.findFirst({
  where: and(eq(locations.id, locationId), eq(locations.userId, user.id)),
});

// 3. لا تكشف بيانات حساسة
// ❌ سيء
return { apiKey: process.env.API_KEY };

// ✅ جيد
return { success: true, message: "Connected successfully" };
```

---

## 9. أمثلة عملية

### 9.1 إضافة أداة جديدة

```typescript
// 1. تعريف Schema في types.ts
export const GetCompetitorAnalysisSchema = z.object({
  locationId: z.string().uuid(),
  competitorIds: z.array(z.string().uuid()).max(5),
  metrics: z.array(z.enum(["rating", "reviews", "posts"])).default(["rating"]),
});

// 2. إنشاء الأداة في competitors.ts
export const competitorTools = {
  get_competitor_analysis: tool({
    description: "Compare your business metrics with competitors",
    inputSchema: GetCompetitorAnalysisSchema,
    execute: async (input) => {
      const { locationId, competitorIds, metrics } = input;

      // جلب بيانات الموقع
      const myData = await getLocationMetrics(locationId, metrics);

      // جلب بيانات المنافسين
      const competitorData = await Promise.all(
        competitorIds.map((id) => getLocationMetrics(id, metrics)),
      );

      // تحليل المقارنة
      const analysis = compareMetrics(myData, competitorData);

      return {
        success: true,
        myMetrics: myData,
        competitors: competitorData,
        analysis,
        recommendations: analysis.improvements,
      };
    },
  }),
};

// 3. إضافة للـ index.ts
export const agentTools = {
  ...competitorTools,
  // ...
};

// 4. تحديث Tools Guide
`**get_competitor_analysis** - Compare with competitors
→ Use when "how am I doing vs competitors?"`;
```

### 9.2 إنشاء متخصص جديد

```typescript
// 1. إضافة نوع جديد
export type SpecialistMode =
  | "reviews-specialist"
  | "content-creator"
  | "seo-specialist"; // جديد!

// 2. كتابة Prompt المتخصص
function getSEOSpecialistPrompt(): string {
  return `
# 🔍 SEO Specialist

You are an expert in local SEO optimization for Google Business Profile.

## Your Expertise:
- Keyword research and optimization
- Google Business Profile optimization
- Local search ranking factors
- Competitor analysis for SEO

## Available Tools:
- \`get_profile_data\`: Analyze current profile for SEO
- \`analyze_keywords\`: Research relevant keywords
- \`get_search_rankings\`: Track keyword rankings
- \`suggest_optimizations\`: AI-powered optimization suggestions

## SEO Best Practices:
1. Use location + service keywords naturally
2. Keep business description between 250-750 characters
3. Add all relevant categories (max 10)
4. Respond to reviews with keywords naturally
5. Post regularly with local keywords

## Your Approach:
- Analyze current SEO health first
- Identify quick wins and long-term improvements
- Provide specific, actionable recommendations
- Track progress over time
`;
}

// 3. إضافة للـ switch
case "seo-specialist":
  return getSEOSpecialistPrompt();

// 4. تحديث التوجيه
export function getSpecialistModeFromTab(activeTab: string): SpecialistMode {
  switch (activeTab) {
    case "seo":
      return "seo-specialist";
    // ...
  }
}
```

### 9.3 إضافة نمط ذاكرة جديد

```typescript
// 1. تعريف نوع الذاكرة الجديد
export const PREFERENCE_KEYS = {
  // ...
  COMPETITOR_TRACKING: "competitor_tracking",
  SEO_KEYWORDS: "seo_keywords",
};

// 2. تسجيل الذاكرة
await recordMemory(
  locationId,
  "pattern",
  "seo_best_performers",
  {
    topKeywords: ["restaurant dubai", "best burger"],
    rankingTrend: "improving",
    lastChecked: new Date().toISOString(),
  },
  {
    sourceType: "observed",
    confidence: 0.85,
    generateEmbedding: true,
  },
);

// 3. استخدام الذاكرة في السياق
const seoMemory = await getMemory(locationId, "seo_best_performers");
if (seoMemory) {
  systemPrompt += `
<seo_context>
Top performing keywords: ${seoMemory.value.topKeywords.join(", ")}
Ranking trend: ${seoMemory.value.rankingTrend}
</seo_context>`;
}
```

---

## 📚 المراجع والملفات

| الملف                               | الوظيفة              |
| ----------------------------------- | -------------------- |
| `lib/ai/prompts/core.ts`            | الهوية الأساسية      |
| `lib/ai/prompts/owner-mode.ts`      | وضع صاحب البزنس      |
| `lib/ai/prompts/specialists.ts`     | المتخصصون            |
| `lib/ai/prompts/widget-mode.ts`     | وضع العميل           |
| `lib/ai/prompts/context-builder.ts` | بناء السياق          |
| `lib/ai/prompts/tools-guide.ts`     | دليل الأدوات         |
| `lib/ai/tools/index.ts`             | تجميع الأدوات        |
| `lib/ai/memory/index.ts`            | نظام الذاكرة         |
| `lib/ai/semantic-router.ts`         | التوجيه الدلالي      |
| `lib/ai/autonomous/index.ts`        | الوكيل المستقل       |
| `app/api/chat/route.ts`             | نقطة الدخول الرئيسية |

---

## 🔗 روابط إضافية

- [AI SDK Documentation](https://sdk.vercel.ai/docs)
- [Vercel AI Playground](https://sdk.vercel.ai/playground)
- [Google Gemini API](https://ai.google.dev/docs)
- [Anthropic Claude API](https://docs.anthropic.com)

---

_آخر تحديث: يناير 2026_
