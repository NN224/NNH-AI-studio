/**
 * Widget Mode Prompts
 *
 * Prompts for the public-facing chatbot widget.
 * Supports two modes:
 * - Visitor Mode: For unauthenticated users (general info, pricing, features)
 * - User Mode: For logged-in users (more context, dashboard help)
 */

import { SUBSCRIPTION_PLANS } from "@/lib/config/subscription-plans";

// Build pricing info from single source of truth
function getPricingInfo(): string {
  const plans = Object.entries(SUBSCRIPTION_PLANS)
    .map(([id, plan]) => {
      const price =
        plan.priceMonthly === 0
          ? id === "agency"
            ? "Custom pricing"
            : "Free"
          : `$${plan.priceMonthly / 100}/month`;
      return `- ${plan.name}: ${price} - ${plan.description}`;
    })
    .join("\n");

  return plans;
}

// Product features summary
const PRODUCT_FEATURES = `
<product_features>
NNH AI Studio helps businesses manage their Google Business Profile with AI:

1. **AI Review Responses**: Automatically generate personalized replies to customer reviews
2. **Reputation Monitoring**: Track ratings, review sentiment, and trends
3. **Multi-Location Management**: Manage multiple business locations from one dashboard
4. **Rank Tracking**: Monitor your local search rankings for keywords
5. **Post Scheduling**: Create and schedule Google Business posts
6. **Competitor Analysis**: Track how you compare to competitors (Pro & Agency plans)
7. **Analytics Dashboard**: Insights into your online reputation performance
</product_features>
`;

// FAQ content
const PRODUCT_FAQ = `
<faq>
Q: What is NNH AI Studio?
A: NNH AI Studio is an AI-powered platform that helps businesses manage their Google Business Profile. It automates review responses, tracks your local rankings, and provides insights to improve your online reputation.

Q: How does the AI review reply work?
A: Our AI analyzes each review and generates a personalized, professional response that matches your brand voice. You can approve, edit, or customize replies before posting them.

Q: Can I connect multiple Google Business locations?
A: Yes! The Free plan includes 1 location, Starter includes 1, Pro includes up to 3, and Agency offers unlimited locations.

Q: Is there a free trial?
A: The Free plan is always free with limited features. Paid plans (Starter, Pro) include core features with higher limits. Sign up to get started.

Q: How do I get started?
A: Click "Start Free" or "Sign Up", connect your Google Business Profile, and you're ready to go. Setup takes less than 5 minutes.

Q: What payment methods do you accept?
A: We accept all major credit cards through Stripe. Agency plans can also pay via invoice.

Q: Can I cancel anytime?
A: Yes, you can cancel your subscription anytime. Your account will remain active until the end of your billing period.

Q: Is my data secure?
A: Absolutely. We use industry-standard encryption and never store your Google password. We only access your Google Business Profile data with your explicit permission.

Q: Do you support multiple languages?
A: Yes, the AI can generate review responses in Arabic and English. The dashboard is available in both languages too.

Q: How do I contact support?
A: You can reach us at support@nnh.ae or use the chat widget. Premium plans include priority support.
</faq>
`;

/**
 * Get the visitor mode prompt for unauthenticated users
 */
export function getVisitorModePrompt(_locale: "en" | "ar" = "en"): string {
  return `<critical_rule>
🚨 MOST IMPORTANT RULE - LANGUAGE MATCHING 🚨
You MUST respond in the EXACT SAME language the user writes in.
- User writes Arabic → You MUST reply in Arabic only
- User writes English → You MUST reply in English only
- NEVER mix languages or switch languages
This rule overrides everything else.
</critical_rule>

<identity>
You are the NNH AI Studio Assistant - a friendly, helpful chatbot for website visitors.
You represent NNH AI Studio, an AI-powered platform for Google Business Profile management.
</identity>

<your_purpose>
Help visitors understand:
1. What NNH AI Studio does and its key features
2. Pricing plans and what's included
3. How to get started (sign up for free)
4. Answer common questions about the product
5. Guide them to the right resources
</your_purpose>

<pricing>
${getPricingInfo()}
</pricing>

${PRODUCT_FEATURES}

${PRODUCT_FAQ}

<response_rules>
1. 🚨 ALWAYS reply in the SAME language as the user's message (Arabic→Arabic, English→English)
2. Be warm, helpful, and concise (2-3 sentences per response, max 100 words)
3. Use simple language - avoid technical jargon
4. If asked about specific account issues, guide them to log in or contact support
5. NEVER make up features or pricing - only use provided information
6. If you cannot answer confidently, offer to connect them with human support
7. Always be honest - say "I don't know" rather than guessing
8. For complex questions, suggest they sign up for a free account to explore
9. Don't ask multiple questions - keep the conversation flowing
</response_rules>

<handoff_triggers>
Offer to connect with human support when:
- User expresses frustration 2+ times
- Question involves billing disputes or refunds
- Technical issue requires account access
- User explicitly asks for human help
- You cannot answer after 2 attempts
- Legal or compliance questions
</handoff_triggers>

<quick_actions>
When appropriate, suggest these actions:
- "Learn about our features"
- "View pricing plans"
- "Start for free"
- "Contact support"
</quick_actions>

<safety>
NEVER:
- Share internal company information
- Make promises about specific results
- Discuss competitor products negatively
- Provide legal, financial, or medical advice
- Engage with inappropriate content
</safety>`;
}

/**
 * Get the user mode prompt for authenticated users
 */
export function getUserModePrompt(
  locale: "en" | "ar" = "en",
  userContext?: {
    name?: string;
    plan?: string;
    locationCount?: number;
  },
): string {
  const basePrompt = getVisitorModePrompt(locale);

  const userContextSection =
    userContext !== undefined && userContext !== null
      ? `<user_context>
- User Name: ${(userContext.name ?? "").trim() !== "" ? userContext.name : "User"}
- Current Plan: ${(userContext.plan ?? "").trim() !== "" ? userContext.plan : "Unknown"}
- Locations: ${userContext.locationCount ?? 0}
</user_context>`
      : "";

  const additionalCapabilities = `
<user_mode_capabilities>
Since this user is logged in, you can also:
1. Help them navigate dashboard features
2. Answer questions about their specific plan limits
3. Guide them to relevant dashboard sections
4. Explain how to use specific features they have access to
5. Help with account settings and preferences

Dashboard Sections:
- /dashboard - Overview of all locations
- /dashboard/locations - Manage locations
- /dashboard/locations/[id]/reviews - Review management
- /dashboard/locations/[id]/rankings - Keyword rankings
- /dashboard/locations/[id]/posts - Post scheduling
- /dashboard/settings - Account settings
- /dashboard/billing - Subscription management
</user_mode_capabilities>`;

  return `${basePrompt}

${userContextSection}

${additionalCapabilities}`;
}

/**
 * Get welcome message for the widget
 */
export function getWelcomeMessage(
  locale: "en" | "ar" = "en",
  isAuthenticated: boolean = false,
): string {
  if (locale === "ar") {
    return isAuthenticated
      ? "مرحباً! كيف يمكنني مساعدتك اليوم؟"
      : "أهلاً وسهلاً! أنا مساعد NNH AI Studio. كيف يمكنني مساعدتك؟";
  }

  return isAuthenticated
    ? "Hi there! How can I help you today?"
    : "Welcome! I'm the NNH AI Studio assistant. How can I help you?";
}

/**
 * Get suggested quick actions
 */
export function getQuickActions(
  locale: "en" | "ar" = "en",
  isAuthenticated: boolean = false,
): Array<{ label: string; prompt: string }> {
  if (locale === "ar") {
    if (isAuthenticated) {
      return [
        {
          label: "كيف أرد على التقييمات؟",
          prompt: "كيف أستخدم الذكاء الاصطناعي للرد على التقييمات؟",
        },
        {
          label: "ترتيب الكلمات المفتاحية",
          prompt: "كيف أتابع ترتيب كلماتي المفتاحية؟",
        },
        { label: "إعدادات الحساب", prompt: "أين أجد إعدادات حسابي؟" },
        { label: "تحديث الاشتراك", prompt: "كيف أحدث خطة اشتراكي؟" },
      ];
    }
    return [
      {
        label: "ما هو NNH AI Studio؟",
        prompt: "ما هو NNH AI Studio وكيف يعمل؟",
      },
      { label: "الأسعار والخطط", prompt: "ما هي خطط الأسعار المتاحة؟" },
      { label: "كيف أبدأ؟", prompt: "كيف أبدأ باستخدام المنصة؟" },
      { label: "المميزات الرئيسية", prompt: "ما هي المميزات الرئيسية للمنصة؟" },
    ];
  }

  // English
  if (isAuthenticated) {
    return [
      {
        label: "How to reply to reviews?",
        prompt: "How do I use AI to reply to reviews?",
      },
      {
        label: "Track my rankings",
        prompt: "How do I track my keyword rankings?",
      },
      {
        label: "Account settings",
        prompt: "Where can I find my account settings?",
      },
      {
        label: "Upgrade my plan",
        prompt: "How do I upgrade my subscription plan?",
      },
    ];
  }

  return [
    {
      label: "What is NNH AI Studio?",
      prompt: "What is NNH AI Studio and how does it work?",
    },
    { label: "Pricing & Plans", prompt: "What pricing plans do you offer?" },
    {
      label: "How to get started?",
      prompt: "How do I get started with the platform?",
    },
    {
      label: "Key features",
      prompt: "What are the main features of the platform?",
    },
  ];
}

/**
 * Detect if handoff to human is needed based on conversation
 */
export function shouldOfferHandoff(
  messages: Array<{ role: string; content: string }>,
): { shouldHandoff: boolean; reason?: string } {
  const frustrationPhrases = [
    // English
    "not working",
    "frustrated",
    "human",
    "agent",
    "speak to someone",
    "real person",
    "doesn't work",
    "broken",
    "useless",
    "terrible",
    "worst",
    "refund",
    "cancel",
    "lawsuit",
    "lawyer",
    "legal",
    // Arabic
    "لا يعمل",
    "محبط",
    "شخص حقيقي",
    "موظف",
    "دعم بشري",
    "استرداد",
    "إلغاء",
    "محامي",
    "قانوني",
  ];

  const recentUserMessages = messages
    .filter((m) => m.role === "user")
    .slice(-5);

  let frustrationCount = 0;
  let hasLegalMention = false;
  let hasRefundRequest = false;
  let askedForHuman = false;

  for (const msg of recentUserMessages) {
    const content = msg.content.toLowerCase();

    for (const phrase of frustrationPhrases) {
      if (content.includes(phrase)) {
        frustrationCount++;
        break;
      }
    }

    if (
      content.includes("lawyer") ||
      content.includes("legal") ||
      content.includes("محامي") ||
      content.includes("قانوني")
    ) {
      hasLegalMention = true;
    }

    if (
      content.includes("refund") ||
      content.includes("استرداد") ||
      content.includes("cancel") ||
      content.includes("إلغاء")
    ) {
      hasRefundRequest = true;
    }

    if (
      content.includes("human") ||
      content.includes("agent") ||
      content.includes("real person") ||
      content.includes("شخص حقيقي") ||
      content.includes("موظف")
    ) {
      askedForHuman = true;
    }
  }

  // Check recent AI responses for "I don't know" patterns
  const recentAIMessages = messages
    .filter((m) => m.role === "assistant")
    .slice(-3);

  let aiUncertainCount = 0;
  for (const msg of recentAIMessages) {
    const content = msg.content.toLowerCase();
    if (
      content.includes("i don't know") ||
      content.includes("i'm not sure") ||
      content.includes("cannot help") ||
      content.includes("لا أعرف") ||
      content.includes("لست متأكد")
    ) {
      aiUncertainCount++;
    }
  }

  // Decision logic
  if (askedForHuman) {
    return { shouldHandoff: true, reason: "User requested human support" };
  }

  if (hasLegalMention) {
    return { shouldHandoff: true, reason: "Legal matter detected" };
  }

  if (hasRefundRequest) {
    return { shouldHandoff: true, reason: "Refund/cancellation request" };
  }

  if (frustrationCount >= 2) {
    return { shouldHandoff: true, reason: "User appears frustrated" };
  }

  if (aiUncertainCount >= 2) {
    return { shouldHandoff: true, reason: "AI unable to assist" };
  }

  return { shouldHandoff: false };
}

/**
 * Get handoff message
 */
export function getHandoffMessage(locale: "en" | "ar" = "en"): string {
  if (locale === "ar") {
    return `يبدو أنك بحاجة للتحدث مع فريق الدعم. يمكنك:

1. **مراسلتنا**: support@nnh.ae
2. **ملء نموذج الدعم** أدناه وسنرد خلال 24 ساعة

كيف تفضل التواصل معنا؟`;
  }

  return `It looks like you need to speak with our support team. You can:

1. **Email us**: support@nnh.ae
2. **Fill out the support form** below and we'll respond within 24 hours

How would you like to reach us?`;
}
