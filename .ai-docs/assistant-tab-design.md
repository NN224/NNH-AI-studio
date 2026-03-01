# Assistant Tab Design (AI Agent)

> **Path:** `/dashboard/locations/[id]/assistant`
> **File map:** `.context/ai-agent-tab-files.md`

---

## Purpose

AI-powered chat assistant for managing Google Business Profile. Users can ask questions, request actions (reply to reviews, create posts, analyze data), and get insights through natural conversation.

---

## Key Features

1. **Conversational UI** - Chat interface with message history
2. **Tool Calling** - AI can execute actions (reply, post, analyze)
3. **Generative UI** - Rich cards for previews and confirmations
4. **Pending Approvals** - Review AI actions before execution
5. **Context Awareness** - AI knows about location, reviews, DNA
6. **Semantic Routing** - Routes queries to specialist agents

---

## Component Structure

```
assistant/page.tsx (Server Component)
├── Assistant Header
│   └── Location name + status
├── Assistant Client
│   ├── Pending Approvals Banner
│   │   └── PendingAction cards
│   └── Chat Interface
│       ├── Chat Header
│       │   └── Model indicator
│       ├── Chat Messages
│       │   └── Message (per message)
│       │       ├── User Message
│       │       ├── Assistant Message
│       │       │   └── Markdown Renderer
│       │       └── Tool Message
│       │           └── Tool UI Cards
│       │               ├── ActionListCard
│       │               ├── BusinessStatsCard
│       │               ├── LocationHealthCard
│       │               ├── PostPreviewCard
│       │               └── ReplyApprovalCard
│       ├── Empty Chat State
│       │   └── Suggested prompts
│       └── Chat Input
│           └── Message input + send button
```

---

## AI Architecture

```
┌─────────────────┐
│  User Message   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌──────────────────┐
│  Semantic       │────►│  Specialist      │
│  Router         │     │  Selection       │
└─────────────────┘     └────────┬─────────┘
                                 │
         ┌───────────────────────┼───────────────────────┐
         │                       │                       │
         ▼                       ▼                       ▼
┌────────────────┐     ┌────────────────┐     ┌────────────────┐
│  Reviews       │     │  Posts         │     │  Analytics     │
│  Specialist    │     │  Specialist    │     │  Specialist    │
└────────────────┘     └────────────────┘     └────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
                                 ▼
                        ┌────────────────┐
                        │  Tool Calls    │
                        │  (if needed)   │
                        └────────┬───────┘
                                 │
                                 ▼
                        ┌────────────────┐
                        │  Response +    │
                        │  Generative UI │
                        └────────────────┘
```

---

## Available Tools

### Reviews Tools (`lib/ai/tools/reviews.ts`)
| Tool | Purpose |
|------|---------|
| `get_recent_reviews` | Fetch recent reviews |
| `search_reviews_semantically` | Semantic review search |
| `reply_to_review` | Generate and post reply |
| `analyze_review_patterns` | Detect patterns/trends |

### Posts Tools (`lib/ai/tools/posts.ts`)
| Tool | Purpose |
|------|---------|
| `create_post` | Preview a new post |
| `execute_post` | Publish post (requires approval) |

### Analytics Tools (`lib/ai/tools/analytics.ts`)
| Tool | Purpose |
|------|---------|
| `get_performance_metrics` | Fetch performance data |
| `get_rating_trend` | Rating over time |
| `compare_periods` | Period comparison |

### Profile Tools (`lib/ai/tools/profile.ts`)
| Tool | Purpose |
|------|---------|
| `get_location_health` | Profile completeness |
| `get_business_info` | Business details |

### Memory Tools (`lib/ai/tools/memory.ts`)
| Tool | Purpose |
|------|---------|
| `remember_fact` | Store business fact |
| `recall_facts` | Retrieve stored facts |

---

## Generative UI Cards

| Card | Trigger | Content |
|------|---------|---------|
| `ReplyApprovalCard` | `reply_to_review` | Review + draft reply + approve/edit |
| `PostPreviewCard` | `create_post` | Post preview + publish button |
| `BusinessStatsCard` | `get_performance_metrics` | Metrics visualization |
| `LocationHealthCard` | `get_location_health` | Score + improvements |
| `ActionListCard` | Multiple actions | List of pending actions |

---

## Pending Approvals Flow

```
┌─────────────────┐
│  AI Action      │
│  (tool call)    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌──────────────────┐
│  Requires       │ Yes │  agentActions    │
│  Approval?      │────►│  table (pending) │
└────────┬────────┘     └────────┬─────────┘
         │ No                    │
         │                       ▼
         │              ┌──────────────────┐
         │              │  Pending Banner  │
         │              │  (UI shows)      │
         │              └────────┬─────────┘
         │                       │
         │              ┌────────┴─────────┐
         │              │                  │
         ▼              ▼                  ▼
┌────────────────┐  ┌────────┐      ┌──────────┐
│  Execute       │  │ Approve│      │  Reject  │
│  Immediately   │  └────┬───┘      └────┬─────┘
└────────────────┘       │               │
                         ▼               ▼
                  ┌────────────┐  ┌────────────┐
                  │  Execute   │  │  Discard   │
                  └────────────┘  └────────────┘
```

---

## Key Actions

| Action | File | Purpose |
|--------|------|---------|
| `sendMessage` | chat.ts | Send chat message |
| `getChatHistory` | chat.ts | Load chat history |
| `approveAction` | chat.ts | Approve pending action |
| `rejectAction` | chat.ts | Reject pending action |

---

## Context Building

```typescript
// lib/ai/prompts/context-builder.ts
const context = await buildContext(locationId, {
  includeReviews: true,      // Recent reviews
  includeBusinessDna: true,  // Voice/style settings
  includeStats: true,        // Performance metrics
  includeMemory: true,       // Learned facts
  includeKnowledgeBase: true // Business knowledge
});
```

---

## User Interactions

1. **Ask Question** - "What's my rating trend this month?"
2. **Request Action** - "Reply to the latest negative review"
3. **Create Content** - "Write a post about our new hours"
4. **Analyze Data** - "What are customers complaining about?"
5. **Approve Actions** - Review AI draft → Approve/Edit → Execute

---

## Guardrails

| Rule | Behavior |
|------|----------|
| `auto_approve` | Low-risk actions execute immediately |
| `require_approval` | Shows in pending banner |
| `block` | AI cannot perform this action |

Configured per-location in `agentGuardrails` table.

---

_See `.context/ai-agent-tab-files.md` for complete file list._
