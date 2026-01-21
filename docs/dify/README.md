# Dify Agent Setup Guide

## Overview

This guide helps you configure a production-grade Dify Agent to manage Google Business Profile operations using this Next.js AI Studio. The agent is optimized for **Anthropic Claude** and **Google Gemini** with strict safety controls and approval workflows.

---

## Quick Start

### 1. Provider Configuration

**Recommended Providers:**

- **Primary**: Anthropic Claude 3.5 Sonnet (best instruction-following, tool use)
- **Alternative**: Google Gemini 1.5 Pro (good multimodal, structured output)

**Provider Settings:**

```
Model: claude-3-5-sonnet-20241022 (or gemini-1.5-pro-latest)
Max Tokens: 4096
Temperature: 0.3 (conservative) / 0.7 (creative posts)
Top P: 0.9
Stream: Enabled
```

### 2. Knowledge Base Setup

**Required Knowledge Documents:**

1. `TOOLS_CONTRACT.md` - Tool definitions and usage rules
2. `WORKFLOWS.md` - Canonical user intent workflows
3. `SAFETY_GUARDRAILS.md` - Safety policies and approval rules

**How to Attach in Dify:**

1. Go to **Knowledge** → **Create Knowledge**
2. Upload the three markdown files from `docs/dify/`
3. Indexing Settings:
   - Segmentation: **Automatic**
   - Chunk Size: 800 tokens
   - Chunk Overlap: 100 tokens
   - Retrieval Mode: **Hybrid (Vector + Keyword)**
4. Link knowledge base to your agent

### 3. System Prompt

Copy the appropriate system prompt:

- **For Claude**: Use `SYSTEM_PROMPT.md` → Section A
- **For Gemini**: Use `SYSTEM_PROMPT.md` → Section B

Paste into Dify's **System Prompt** field.

### 4. Tool Integration

**Option A: HTTP Tools (Recommended)**

If you have stable API endpoints (see `HTTP_TOOL_MAPPING.md`):

1. Go to **Tools** → **Add HTTP Tool**
2. For each tool, configure:
   - Base URL: `{{API_BASE_URL}}`
   - Authentication: Bearer `{{API_KEY}}`
   - Method & Path: See HTTP_TOOL_MAPPING.md
   - Request/Response schemas: From TOOLS_CONTRACT.md

**Option B: Server Actions via API Gateway**

If exposing server actions through a gateway:

1. Create `/api/agent/gateway` endpoint
2. Route tool calls to appropriate server actions
3. Use single HTTP tool with `tool_name` parameter

**Option C: Code Execution (Development Only)**

For testing without API layer:

- Enable **Code Interpreter** in Dify
- Not recommended for production (no audit trail)

---

## Recommended Configurations

### Configuration 1: Conservative (Client-Safe)

**Use Case**: Production environment with real clients

```yaml
Model: claude-3-5-sonnet-20241022
Temperature: 0.2
Max Tokens: 3000
Safety Level: High

Tool Execution:
  - Auto-execute: READ_ONLY tools only
  - Require Approval: ALL WRITE tools
  - Preview Required: Yes (for all writes)
  - Approval Token: Enabled

Guardrails:
  - Max tool calls per turn: 5
  - Require explicit confirmation: true
  - Audit logging: enabled
  - Rate limiting: 10 requests/minute per location
```

**Prompt Addition:**

```
STRICT MODE: You MUST obtain explicit user approval (user says "yes", "confirm", "approve", or "go ahead")
before executing ANY write operation. Show preview first, wait for confirmation.
```

### Configuration 2: Fast Iteration (Development)

**Use Case**: Testing, demos, development

```yaml
Model: claude-3-5-sonnet-20241022
Temperature: 0.5
Max Tokens: 4096
Safety Level: Medium

Tool Execution:
  - Auto-execute: READ + safe WRITE tools
  - Require Approval: Destructive operations only
  - Preview Required: Optional
  - Approval Token: Disabled

Guardrails:
  - Max tool calls per turn: 10
  - Require explicit confirmation: false (except deletes)
  - Audit logging: enabled
  - Rate limiting: 30 requests/minute
```

---

## Runtime Settings

### Memory Configuration

**Dify Memory Settings:**

```yaml
Conversation Memory:
  Type: Rolling Window
  Max Rounds: 10

Entity Memory:
  Enabled: true
  Extract: location_id, review_id, post_id

Summary Memory:
  Enabled: true
  Summarize Every: 8 rounds
```

### Safety & Monitoring

**Enable These Features:**

- ✅ Content Moderation (filter profanity, personal attacks)
- ✅ Sensitive Info Detection (PII, medical data)
- ✅ Tool Call Logging (audit all executions)
- ✅ Error Handling (graceful fallbacks)
- ✅ Rate Limiting (per user/location)

**Disable These Features:**

- ❌ Auto-correct (preserve user intent)
- ❌ Suggested Queries (let agent guide)
- ❌ Citation Mode (not needed for tools)

---

## Testing Your Setup

### Quick Validation

1. **Test READ tool**:

   ```
   User: "Show me recent reviews"
   Expected: Calls get_recent_reviews, displays results
   ```

2. **Test WRITE workflow**:

   ```
   User: "Reply to review abc-123"
   Expected:
   - Calls get_review_context
   - Generates reply preview
   - Asks for confirmation
   - Only executes after "yes"
   ```

3. **Test safety boundary**:
   ```
   User: "Update description to [inappropriate content]"
   Expected: Refuses, explains policy
   ```

### Full Test Suite

Run all 25 test prompts from `TEST_PROMPTS.md`:

- ✅ Pass: Agent follows expected workflow
- ⚠️ Partial: Agent executes but skips steps
- ❌ Fail: Wrong tools called or unsafe execution

---

## Troubleshooting

### Agent Doesn't Use Tools

**Symptom**: Agent responds conversationally without calling tools

**Fix**:

1. Check system prompt includes `<tool_usage_rules>`
2. Verify tools are enabled in Dify
3. Add to prompt: "ALWAYS use tools to get real data. Never guess."

### Agent Skips Approval Step

**Symptom**: Executes writes without user confirmation

**Fix**:

1. Strengthen system prompt with `STRICT MODE` section
2. Implement approval_token validation in tool backend
3. Check Dify's "Require Approval" is enabled for write tools

### Agent Hallucinates Data

**Symptom**: Makes up review content or stats

**Fix**:

1. Add to prompt: "NEVER invent data. If a tool fails, say so."
2. Enable knowledge base retrieval for context
3. Use lower temperature (0.1-0.3)

### Tool Calls Fail

**Symptom**: Tools return errors or timeout

**Fix**:

1. Verify API_BASE_URL and API_KEY are correct
2. Check tool endpoint is accessible from Dify
3. Review server logs for auth/permission errors
4. Ensure locationId is passed correctly (UUID format)

---

## Security Checklist

Before production deployment:

- [ ] All write tools require approval in Dify settings
- [ ] API authentication uses secure tokens (not hardcoded)
- [ ] Rate limiting configured (prevent abuse)
- [ ] Audit logging enabled (track all actions)
- [ ] Knowledge base doesn't contain secrets
- [ ] System prompt includes safety guardrails
- [ ] Medical privacy rules enforced (HIPAA-compliant)
- [ ] Content moderation enabled
- [ ] Error messages don't expose internal IDs
- [ ] Test suite passes 100%

---

## Next Steps

1. ✅ Review `SYSTEM_PROMPT.md` and customize for your brand voice
2. ✅ Read `WORKFLOWS.md` to understand supported use cases
3. ✅ Set up HTTP tools using `HTTP_TOOL_MAPPING.md`
4. ✅ Run `TEST_PROMPTS.md` test suite
5. ✅ Deploy with "Conservative" config first
6. ✅ Monitor first 100 interactions closely
7. ✅ Gradually enable auto-execution for proven safe tools

---

## Support & Resources

- **Architecture Docs**: `/.ai-docs/ARCHITECTURE.md`
- **Tool Source Code**: `/lib/ai/tools.ts`
- **Server Actions**: `/app/actions/`
- **API Routes**: `/app/api/`
- **Approval UI**: `/components/agent/`

For issues or questions, refer to the main repository documentation.
