# AI Integration Documentation

This directory contains the unified AI integration for NNH AI Studio, supporting multiple providers:

- **Google Gemini** (Gemini 2.0 Flash, Gemini 2.0 Pro)
- **Anthropic Claude** (Claude 4.5 Sonnet, Claude 4.5 Haiku)

## 📦 Installation

```bash
npm install @google/generative-ai @anthropic-ai/sdk
```

## 🔑 Environment Variables

Add the following to your `.env` file:

```env
# AI Provider Selection (optional - auto-detects based on available keys)
AI_PROVIDER=gemini  # Options:  "gemini" | "claude"

# Google Gemini
GOOGLE_AI_API_KEY=AI...

# Anthropic Claude
ANTHROPIC_API_KEY=sk-ant-...
```

### How Provider Selection Works

1. **Explicit Selection**: Set `AI_PROVIDER` to `"gemini"` or `"claude"`
2. **Auto-Detection**: If `AI_PROVIDER` is not set, the system automatically selects the first available provider in this order:
   - Gemini (if `GOOGLE_AI_API_KEY` is set)
   - Claude (if `ANTHROPIC_API_KEY` is set)

## 🏗️ Architecture

```
lib/ai/
├── config.ts          # Provider configuration and client initialization
├── adapter.ts         # Unified adapter for all providers
├── prompts.ts         # System prompts for AI agents
├── tools.ts           # AI function calling tools
└── generate-reply.ts  # Review reply generation (uses adapter)
```

## 🚀 Usage

### Basic Usage (Review Replies)

```typescript
import { generateReviewReply } from "@/lib/ai/generate-reply";

const result = await generateReviewReply(
  {
    reviewerName: "John Doe",
    comment: "Great service!",
    rating: 5,
  },
  "Your Business Name",
);

if (result.success) {
  console.log(result.reply);
}
```

### Advanced Usage (Direct AI Calls)

```typescript
import { generateText, type AIMessage } from "@/lib/ai/adapter";

const messages: AIMessage[] = [
  {
    role: "system",
    content: "You are a helpful assistant.",
  },
  {
    role: "user",
    content: "Hello, how are you?",
  },
];

const result = await generateText(messages, {
  provider: "gemini", // Optional: override active provider
  maxTokens: 500,
  temperature: 0.7,
});

if (result.success) {
  console.log(result.text);
}
```

### Provider-Specific Usage

```typescript
import { generateText } from "@/lib/ai/adapter";

// Use Gemini specifically
const geminiResult = await generateText(messages, {
  provider: "gemini",
  model: AI_CONFIG.chatModel,
});

// Use Claude specifically
const claudeResult = await generateText(messages, {
  provider: "claude",
  model: "claude-haiku-4-5-20251001",
});
```

## 📊 Available Models

### Google Gemini

- **Primary (all text)**: `claude-haiku-5-5` (thinking off, effort low)
- **Fallback**: `gemini-3.5-flash-lite`
- **Embeddings**: `gemini-embedding-001` at 768 dimensions (Anthropic has no embeddings API)
- Model IDs live only in `lib/ai/config.ts`; never hardcode them elsewhere.

### Anthropic Claude

- **Default**: `claude-haiku-4-5-20251001` (fast, affordable)
- **Sonnet**: `claude-sonnet-4-5-20250514` (balanced, most capable)

## 🎯 Configuration

Modify `lib/ai/config.ts` to change default settings:

```typescript
export const AI_CONFIG: Record<AIProvider, AIProviderConfig> = {
  gemini: {
    provider: "gemini",
    model: AI_MODELS.gemini.default,
    maxTokens: 500,
    temperature: 0.7,
  },
  claude: {
    provider: "claude",
    model: AI_MODELS.claude.default,
    maxTokens: 500,
    temperature: 0.7,
  },
};
```

## ⚠️ Error Handling

All AI functions return a unified error format:

```typescript
interface GenerateResult {
  success: boolean;
  text?: string;
  error?: string;
  errorCode?:
    | "API_ERROR"
    | "QUOTA_EXCEEDED"
    | "INVALID_INPUT"
    | "NO_API_KEY"
    | "RATE_LIMIT";
}
```

Example:

```typescript
const result = await generateText(messages);

if (!result.success) {
  switch (result.errorCode) {
    case "NO_API_KEY":
      console.error("API key not configured");
      break;
    case "QUOTA_EXCEEDED":
      console.error("API quota exceeded");
      break;
    case "RATE_LIMIT":
      console.error("Rate limit hit, retry later");
      break;
    default:
      console.error(result.error);
  }
}
```

## 💡 Tips

1. **Cost Optimization**: Use Gemini 2.0 Flash or Claude Haiku for high-volume, simple tasks
2. **Quality**: Use Gemini 2.0 Flash Thinking for complex reasoning tasks
3. **Speed**: Gemini 2.0 Flash is generally fastest
4. **Provider Switching**: Change `AI_PROVIDER` in `.env` to instantly switch providers
5. **Fallback**: Keep multiple API keys configured for automatic failover

## 🔒 Security

- Never commit `.env` files to version control
- API keys are validated at startup
- All API calls include error handling for invalid/expired keys
- Rate limiting and quota errors are handled gracefully

## 🧪 Testing

Test different providers by changing the `AI_PROVIDER` environment variable:

```bash
# Test with Gemini
AI_PROVIDER=gemini npm run dev

# Test with Claude
AI_PROVIDER=claude npm run dev

```

## 📝 Migration from OpenAI-only

If you were using the old OpenAI-only implementation:

1. ✅ No code changes needed for existing `generateReviewReply()` calls
2. ✅ Add new provider API keys to `.env`
3. ✅ Set `AI_PROVIDER` to switch providers
4. ✅ All existing functionality works with any provider

## 🤝 Contributing

When adding new AI features:

1. Use the `generateText()` adapter for all AI calls
2. Follow the existing message format (system, user, assistant)
3. Add proper error handling with error codes
4. Test with both providers (Gemini and Claude) before committing

## 📚 Resources

- [Google Gemini API Docs](https://ai.google.dev/gemini-api/docs)
- [Anthropic Claude API Docs](https://docs.anthropic.com/en/api)
