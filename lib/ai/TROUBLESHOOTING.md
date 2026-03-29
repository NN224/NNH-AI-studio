# AI Provider Troubleshooting Guide

## Quick Diagnostic

Run this command to test all providers:

```bash
npm run test:ai
```

This will test all configured AI providers and show which ones are working.

---

## Common Issues & Solutions

### 1. Gemini 404 Error: "Model not found"

**Error:**

```
[GoogleGenerativeAI Error]: Error fetching from https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent: [404 Not Found]
```

**Causes & Solutions:**

#### A. API Key Doesn't Have Access to Gemini Models

**Solution:**

1. Go to <https://aistudio.google.com/>
2. Sign in with your Google account
3. Check if you can access Gemini models in the UI
4. If not, you may need to:
   - Enable the Gemini API for your Google Cloud project
   - Check regional restrictions (Gemini may not be available in all countries)

#### B. API Key Format Issue

**Solution:**

1. Verify your API key format in `.env`:
   ```env
   GOOGLE_AI_API_KEY=AIzaSy...  # Should start with "AIza"
   ```
2. Regenerate your API key at <https://aistudio.google.com/app/apikey>
3. Copy the entire key (including "AIza" prefix)

#### C. Model Name Changed or Deprecated

**Solution:**
Our system automatically tries fallback models:

1. `gemini-1.5-flash-latest` (primary)
2. `gemini-1.5-flash` (fallback 1)
3. `gemini-1.0-pro` (fallback 2)

If all fail, check Google's current model list:

- Visit: <https://ai.google.dev/models/gemini>

---

### 2. OpenAI Quota Exceeded

**Error:**

```
OpenAI quota exceeded. Please check your billing.
```

**Solution:**

1. Check your OpenAI billing: <https://platform.openai.com/account/billing>
2. Add payment method or increase quota
3. Temporary workaround: Switch to Gemini or Claude

```env
AI_PROVIDER=gemini  # or claude
```

---

### 3. Claude API Key Invalid

**Error:**

```
Invalid Claude API key.
```

**Solution:**

1. Verify key format in `.env`:
   ```env
   ANTHROPIC_API_KEY=sk-ant-...  # Should start with "sk-ant-"
   ```
2. Generate new key: <https://console.anthropic.com/settings/keys>
3. Ensure you're using an API key, not an organization ID

---

### 4. No AI Provider Configured

**Error:**

```
Warning: No AI provider API keys found. AI features will not work.
```

**Solution:**
Add at least one API key to your `.env`:

```env
# Choose ONE or MORE of these:

# Google Gemini (FREE tier available)
GOOGLE_AI_API_KEY=AIzaSy...

# Anthropic Claude
ANTHROPIC_API_KEY=sk-ant-...

# OpenAI
OPENAI_API_KEY=sk-proj-...
```

---

### 5. Rate Limit Errors

**Error:**

```
Rate limit exceeded. Please try again later.
```

**Solution:**

1. **Immediate:** Wait 1-5 minutes and retry
2. **Short-term:** Switch to a different provider:
   ```env
   AI_PROVIDER=claude  # Switch from gemini to claude
   ```
3. **Long-term:** Upgrade your API plan or implement request queuing

---

## Provider-Specific Setup

### Google Gemini Setup

1. **Get API Key:**
   - Visit: <https://aistudio.google.com/app/apikey>
   - Click "Create API Key"
   - Copy the key (starts with "AIza")

2. **Add to .env:**

   ```env
   GOOGLE_AI_API_KEY=your-google-ai-api-key-here
   AI_PROVIDER=gemini
   ```

3. **Verify:**
   ```bash
   npm run test:ai
   ```

### OpenAI Setup

1. **Get API Key:**
   - Visit: <https://platform.openai.com/api-keys>
   - Click "Create new secret key"
   - Copy the key (starts with "sk-proj-" or "sk-")

2. **Add to .env:**

   ```env
   OPENAI_API_KEY=sk-proj-XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
   AI_PROVIDER=openai
   ```

3. **Verify:**
   ```bash
   npm run test:ai
   ```

### Anthropic Claude Setup

1. **Get API Key:**
   - Visit: <https://console.anthropic.com/settings/keys>
   - Click "Create Key"
   - Copy the key (starts with "sk-ant-")

2. **Add to .env:**

   ```env
   ANTHROPIC_API_KEY=sk-ant-XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
   AI_PROVIDER=claude
   ```

3. **Verify:**
   ```bash
   npm run test:ai
   ```

---

## Advanced Debugging

### Enable Detailed Logging

Check server console for detailed error messages:

```bash
npm run dev
```

Look for messages like:

- `✅ Active AI Provider: gemini (gemini-1.5-flash-latest)`
- `⚠️ Gemini model "gemini-1.5-flash" not available, trying fallback...`
- `✅ Gemini: Successfully used model "gemini-1.0-pro"`

### Test Specific Provider

Temporarily force a specific provider in your code:

```typescript
import { generateText } from "@/lib/ai/adapter";

const result = await generateText(messages, {
  provider: "gemini", // Test gemini specifically
});
```

### Check Environment Variables

Verify your environment variables are loaded:

```typescript
console.log(
  "Gemini Key:",
  process.env.GOOGLE_AI_API_KEY ? "✓ Set" : "✗ Missing",
);
console.log("OpenAI Key:", process.env.OPENAI_API_KEY ? "✓ Set" : "✗ Missing");
console.log(
  "Claude Key:",
  process.env.ANTHROPIC_API_KEY ? "✓ Set" : "✗ Missing",
);
```

---

## Cost Optimization Tips

### Free Tiers (as of 2025)

1. **Google Gemini:**
   - ✅ Generous free tier
   - 60 requests per minute
   - 1500 requests per day
   - Best for: Development and low-volume production

2. **Anthropic Claude:**
   - ⚠️ Pay-as-you-go only
   - $5 free credit for new users
   - Best for: Production with budget

3. **OpenAI:**
   - ⚠️ Pay-as-you-go only
   - $5 free credit for new users (expired after 3 months)
   - Best for: High-quality responses

### Recommendation for Production

```env
# Primary: Gemini (free tier)
AI_PROVIDER=gemini
GOOGLE_AI_API_KEY=AIzaSy...

# Backup: Claude (if quota exceeded)
ANTHROPIC_API_KEY=sk-ant-...
```

Switch providers dynamically if you hit rate limits.

---

## Still Having Issues?

1. **Check Provider Status:**
   - Gemini: <https://status.cloud.google.com/>
   - OpenAI: <https://status.openai.com/>
   - Claude: <https://status.anthropic.com/>

2. **Review API Documentation:**
   - Gemini: <https://ai.google.dev/gemini-api/docs>
   - OpenAI: <https://platform.openai.com/docs>
   - Claude: <https://docs.anthropic.com/>

3. **Run Diagnostic:**

   ```bash
   npm run test:ai
   ```

4. **Check Server Logs:**
   Look for `[Gemini]`, `[OpenAI]`, or `[Claude]` prefixed error messages in your console.

---

## Quick Reference

| Issue                 | Quick Fix                                   |
| --------------------- | ------------------------------------------- |
| Gemini 404            | Try switching to `gemini-1.0-pro` in config |
| Rate limit            | Wait 5 min or switch provider               |
| No API key            | Add to `.env` and restart server            |
| Wrong provider active | Set `AI_PROVIDER` in `.env`                 |
| Testing               | Run `npm run test:ai`                       |
