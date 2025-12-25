# AI Integration Documentation

This directory contains the unified AI integration for NNH AI Studio, supporting multiple providers:
- **OpenAI** (GPT-4, GPT-4o-mini, GPT-3.5)
- **Google Gemini** (Gemini 1.5 Flash, Gemini 1.5 Pro)
- **Anthropic Claude** (Claude 3.5 Sonnet, Claude 3.5 Haiku)

## 📦 Installation

```bash
npm install @google/generative-ai @anthropic-ai/sdk
```

## 🔑 Environment Variables

Add the following to your `.env` file:

```env
# AI Provider Selection (optional - auto-detects based on available keys)
AI_PROVIDER=gemini  # Options: "openai" | "gemini" | "claude"

# OpenAI
OPENAI_API_KEY=sk-...

# Google Gemini
GOOGLE_AI_API_KEY=AI...

# Anthropic Claude
ANTHROPIC_API_KEY=sk-ant-...
```

### How Provider Selection Works:

1. **Explicit Selection**: Set `AI_PROVIDER` to `"openai"`, `"gemini"`, or `"claude"`
2. **Auto-Detection**: If `AI_PROVIDER` is not set, the system automatically selects the first available provider in this order:
   - OpenAI (if `OPENAI_API_KEY` is set)
   - Gemini (if `GOOGLE_AI_API_KEY` is set)
   - Claude (if `ANTHROPIC_API_KEY` is set)

## 🏗️ Architecture

```
lib/ai/
├── config.ts          # Provider configuration and client initialization
├── adapter.ts         # Unified adapter for all providers
├── generate-reply.ts  # Review reply generation (uses adapter)
└── openai.ts          # Convenience exports
```

## 🚀 Usage

### Basic Usage (Review Replies)

```typescript
import { generateReviewReply } from "@/lib/ai/openai";

const result = await generateReviewReply(
  {
    reviewerName: "John Doe",
    comment: "Great service!",
    rating: 5,
  },
  "Your Business Name"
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

// Use OpenAI specifically
const openaiResult = await generateText(messages, {
  provider: "openai",
  model: "gpt-4o",
});

// Use Gemini specifically
const geminiResult = await generateText(messages, {
  provider: "gemini",
  model: "gemini-1.5-pro",
});

// Use Claude specifically
const claudeResult = await generateText(messages, {
  provider: "claude",
  model: "claude-3-5-sonnet-20241022",
});
```

## 📊 Available Models

### OpenAI
- **Default**: `gpt-4o-mini` (fast, cost-effective)
- **Advanced**: `gpt-4o` (most capable)
- **Cheap**: `gpt-3.5-turbo` (legacy, cheapest)

### Google Gemini
- **Default**: `gemini-2.0-flash-exp` (latest, fastest)
- **Advanced**: `gemini-2.0-flash-thinking-exp-01-21` (reasoning capabilities)
- **Stable**: `gemini-1.5-flash` (production-ready)
- **Pro**: `gemini-1.5-pro` (most capable)

### Anthropic Claude
- **Default**: `claude-3-5-sonnet-20241022` (balanced)
- **Advanced**: `claude-3-5-sonnet-20241022` (most capable)
- **Cheap**: `claude-3-5-haiku-20241022` (fast, affordable)

## 🎯 Configuration

Modify `lib/ai/config.ts` to change default settings:

```typescript
export const AI_CONFIG: Record<AIProvider, AIProviderConfig> = {
  openai: {
    provider: "openai",
    model: AI_MODELS.openai.default,
    maxTokens: 500,
    temperature: 0.7,
  },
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

1. **Cost Optimization**: Use Gemini Flash or Claude Haiku for high-volume, simple tasks
2. **Quality**: Use GPT-4o or Gemini Pro for complex reasoning tasks
3. **Speed**: Gemini Flash is generally fastest, followed by GPT-4o-mini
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

# Test with OpenAI
AI_PROVIDER=openai npm run dev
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
4. Test with all three providers before committing

## 📚 Resources

- [OpenAI API Docs](https://platform.openai.com/docs)
- [Google Gemini API Docs](https://ai.google.dev/gemini-api/docs)
- [Anthropic Claude API Docs](https://docs.anthropic.com/en/api)
