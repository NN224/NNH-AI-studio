# 03: إظهار Semantic Router بالـ Chat UI 🧭

## المشكلة

عندك semantic router متطور (30KB كود!) يوجه الرسائل لـ agents متخصصين.
لكن العميل **ما يعرف أبداً** إنه في routing صاير.

### شو يصير حالياً

1. العميل يكتب "show me my reviews"
2. الـ semantic router يحدد: agent = `review-specialist`, confidence = 0.92
3. الـ response headers ترجع: `X-Routed-Agent: review-specialist`, `X-Route-Confidence: 0.92`
4. **الـ frontend يتجاهل هاي الـ headers تماماً**
5. العميل يشوف رد عادي بدون أي indication

---

## الحل

### الطريقة: قراءة الـ Response Headers بالـ Chat

**ملف الـ chat hook أو component اللي يستقبل الـ response:**

بعد ما يوصل الـ response من `/api/chat`:

```typescript
// اقرأ الـ routing headers
const routedAgent = response.headers.get("X-Routed-Agent");
const routeConfidence = response.headers.get("X-Route-Confidence");
```

### عرض بسيط بالـ UI

**خيار 1: Badge صغير فوق رد الـ AI (مُوصى)**

```tsx
{
  routedAgent && (
    <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
      <BotIcon className="h-3 w-3" />
      <span>{getAgentLabel(routedAgent)}</span>
    </div>
  );
}
```

**خيار 2: Tooltip على اسم الـ AI**
عند hover على "NNH Assistant" يظهر:

> Handled by: Review Specialist (92% confidence)

### Agent Labels (ترجمة الأسماء التقنية)

```typescript
const agentLabels: Record<string, string> = {
  "review-specialist": "Review Expert",
  "profile-manager": "Profile Manager",
  "analytics-expert": "Analytics Expert",
  "post-creator": "Content Creator",
  general: "General Assistant",
  // أضف حسب الـ agents عندك
};

function getAgentLabel(agent: string): string {
  return agentLabels[agent] || "AI Assistant";
}
```

---

## ⚠️ ملاحظة مهمة

إذا الـ chat بيستخدم **streaming** (useChat من Vercel AI SDK):

- الـ headers تيجي مع أول response chunk
- لازم تقرأها من الـ `onResponse` callback:

```typescript
const { messages } = useChat({
  api: "/api/chat",
  onResponse(response) {
    const agent = response.headers.get("X-Routed-Agent");
    const confidence = response.headers.get("X-Route-Confidence");
    // خزنها بـ state
    setCurrentAgent(agent);
    setRouteConfidence(confidence);
  },
});
```

---

## التحقق

- [ ] الـ response headers بتنقرأ
- [ ] Badge أو indicator ظاهر فوق رد الـ AI
- [ ] الاسم واضح ومفهوم (مش technical name)
- [ ] ما في flash أو layout shift لما يظهر الـ badge
