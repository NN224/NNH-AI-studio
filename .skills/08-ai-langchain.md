# 🤖 OpenAI + LangChain Integration

## 🎯 **Setup OpenAI**

### **1. Install Dependencies**

```bash
# Already installed ✅
pnpm add openai langchain @langchain/openai
```

### **2. Create OpenAI Client**

**Create: `lib/ai/client.ts`**

```typescript
import OpenAI from 'openai';

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});
```

---

## 💬 **Pattern 1: Simple AI Reply Generator**

**Create: `lib/ai/reply-generator.ts`**

```typescript
import { openai } from './client';

export async function generateReply({
  rating,
  comment,
  tone = 'professional',
}: {
  rating: number;
  comment: string | null;
  tone?: 'professional' | 'friendly' | 'casual';
}) {
  const tonePrompts = {
    professional: 'Be professional and courteous.',
    friendly: 'Be warm and friendly.',
    casual: 'Be casual and conversational.',
  };

  const prompt = `Generate a ${tone} reply to this ${rating}-star review:
Review: "${comment || 'No comment provided'}"

${tonePrompts[tone]}
Keep it under 100 words.
Do not include greetings or signatures.`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: 'You are a helpful assistant that generates professional review replies.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
    max_tokens: 200,
    temperature: 0.7,
  });

  return response.choices[0]?.message?.content || '';
}
```

---

## 🧠 **Pattern 2: LangChain Chat Agent**

**Create: `lib/ai/chat-agent.ts`**

```typescript
import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';

const model = new ChatOpenAI({
  modelName: 'gpt-4o-mini',
  temperature: 0.7,
  maxTokens: 500,
});

export async function chatWithAI({
  message,
  systemPrompt,
  history = [],
}: {
  message: string;
  systemPrompt?: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}) {
  const messages = [];

  // Add system message
  if (systemPrompt) {
    messages.push(new SystemMessage(systemPrompt));
  }

  // Add history
  for (const msg of history) {
    if (msg.role === 'user') {
      messages.push(new HumanMessage(msg.content));
    } else {
      messages.push(new SystemMessage(msg.content));
    }
  }

  // Add current message
  messages.push(new HumanMessage(message));

  // Get response
  const response = await model.invoke(messages);

  return response.content;
}
```

---

## 🎯 **Pattern 3: Business Personality System**

**Create: `lib/ai/personality.ts`**

```typescript
import { db } from '@/lib/db';
import { gmbLocations } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { chatWithAI } from './chat-agent';

export async function getBusinessPersonality(locationId: string) {
  const [location] = await db
    .select()
    .from(gmbLocations)
    .where(eq(gmbLocations.id, locationId));

  if (!location) {
    throw new Error('Location not found');
  }

  // Build personality prompt
  return `You are an AI assistant for ${location.locationName}.
Business Type: ${location.category || 'General Business'}
Location: ${location.city}, ${location.country}

Tone: Professional and helpful
Focus: Customer service excellence
Key traits: Responsive, knowledgeable, friendly

Always mention the business name when relevant.
Respond in a way that reflects this business's values.`;
}

export async function chatWithBusiness({
  locationId,
  message,
  history = [],
}: {
  locationId: string;
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}) {
  const personality = await getBusinessPersonality(locationId);

  return await chatWithAI({
    message,
    systemPrompt: personality,
    history,
  });
}
```

---

## 📊 **Pattern 4: Review Sentiment Analysis**

**Create: `lib/ai/sentiment.ts`**

```typescript
import { openai } from './client';

export async function analyzeSentiment(comment: string) {
  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: 'Analyze the sentiment of this review. Respond with only: positive, neutral, or negative.',
      },
      {
        role: 'user',
        content: comment,
      },
    ],
    max_tokens: 10,
    temperature: 0.3,
  });

  const sentiment = response.choices[0]?.message?.content?.toLowerCase();
  
  if (sentiment?.includes('positive')) return 'positive';
  if (sentiment?.includes('negative')) return 'negative';
  return 'neutral';
}
```

---

## 🔥 **Usage Examples**

### **In API Route:**

```typescript
// app/api/reviews/ai-reply/route.ts
import { generateReply } from '@/lib/ai/reply-generator';

export async function POST(request: Request) {
  const { reviewId } = await request.json();
  
  // Get review from database
  const review = await getReview(reviewId);
  
  // Generate AI reply
  const reply = await generateReply({
    rating: review.rating,
    comment: review.comment,
    tone: 'professional',
  });

  return Response.json({ reply });
}
```

### **In Chat Endpoint:**

```typescript
// app/api/ai/chat/route.ts
import { chatWithBusiness } from '@/lib/ai/personality';

export async function POST(request: Request) {
  const { locationId, message, history } = await request.json();

  const response = await chatWithBusiness({
    locationId,
    message,
    history,
  });

  return Response.json({ response });
}
```

---

## ✅ **Checklist**

```
□ OpenAI API key set
□ Client created
□ Reply generator working
□ Chat agent implemented
□ Personality system setup
□ Tested with real data
```

## 🎯 **Next:** `09-vector-memory.md`
