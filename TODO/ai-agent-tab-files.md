# AI Agent Tab Files

## Main Pages (2 files)

- `app/(dashboard)/dashboard/locations/[id]/assistant/page.tsx`
- `app/(dashboard)/dashboard/locations/[id]/assistant/assistant-client.tsx`

---

## Chat Components (5 files)

- `app/(dashboard)/dashboard/locations/[id]/_components/chat/index.ts`
- `app/(dashboard)/dashboard/locations/[id]/_components/chat/chat-interface.tsx`
- `app/(dashboard)/dashboard/locations/[id]/_components/chat/chat-messages.tsx`
- `app/(dashboard)/dashboard/locations/[id]/_components/chat/chat-header.tsx`
- `app/(dashboard)/dashboard/locations/[id]/_components/chat/chat-sidebar.tsx`

---

## Agent UI Components (10 files)

### Core Components

- `components/agent/chat-loading.tsx`
- `components/agent/empty-chat-state.tsx`
- `components/agent/markdown-renderer.tsx`
- `components/agent/pending-approvals-banner.tsx`
- `components/agent/tool-message-renderer.tsx`

### Tool UI Cards

- `components/agent/tool-ui/action-list-card.tsx`
- `components/agent/tool-ui/business-stats-card.tsx`
- `components/agent/tool-ui/location-health-card.tsx`
- `components/agent/tool-ui/post-preview-card.tsx`
- `components/agent/tool-ui/reply-approval-card.tsx`

---

## Hooks (1 file)

- `app/(dashboard)/dashboard/locations/[id]/_hooks/use-chat-management.ts`

---

## API Routes (2 files)

- `app/api/chat/route.ts` - Main chat endpoint
- `app/api/chat/public/route.ts` - Public/widget chat endpoint

---

## Actions (1 file)

- `app/actions/chat.ts`

---

## AI Core Library (28 files)

### Main AI Files

- `lib/ai/config.ts`
- `lib/ai/adapter.ts`
- `lib/ai/generate-reply.ts`
- `lib/ai/reply-confidence.ts`
- `lib/ai/track-usage.ts`
- `lib/ai/embeddings.ts`
- `lib/ai/semantic-router.ts`

### AI Tools

- `lib/ai/tools/index.ts`
- `lib/ai/tools/types.ts`
- `lib/ai/tools/reviews.ts`
- `lib/ai/tools/posts.ts`
- `lib/ai/tools/profile.ts`
- `lib/ai/tools/analytics.ts`
- `lib/ai/tools/memory.ts`
- `lib/ai/tools/notifications.ts`

### AI Prompts

- `lib/ai/prompts/index.ts`
- `lib/ai/prompts/core.ts`
- `lib/ai/prompts/helpers.ts`
- `lib/ai/prompts/context-builder.ts`
- `lib/ai/prompts/tools-guide.ts`
- `lib/ai/prompts/specialists.ts`
- `lib/ai/prompts/owner-mode.ts`
- `lib/ai/prompts/widget-mode.ts`
- `lib/ai/prompts/post-generator.ts`

### AI Memory

- `lib/ai/memory/index.ts`
- `lib/ai/memory/memory-injector.ts`

### Review Analysis

- `lib/ai/review-analysis/index.ts`
- `lib/ai/review-analysis/pattern-detector.ts`

---

## Tests (1 file)

- `tests/e2e/agent-os-journey.spec.ts`

---

## Related Files

- `app/(dashboard)/dashboard/locations/[id]/_components/tabs-navigation.tsx` - Tab navigation
- `messages/en.json` - English translations
- `messages/ar.json` - Arabic translations
