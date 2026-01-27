# Private Owner Notes

## Drizzle Commands

```bash
npx drizzle-kit generate
npx drizzle-kit push
npx drizzle-kit studio
```

## Useful Commands

```bash
pnpm pre-deploy           # الفحص الشامل
pnpm pre-deploy:quick     # بدون tests
pnpm pre-deploy:full      # مع build test
pnpm pre-deploy:verbose   # تفاصيل كاملة
```

---

## Overview Tab Files

```
app/(dashboard)/dashboard/locations/[id]/
├── page.tsx
└── overview-client.tsx

components/dashboard/overview/
├── index.ts
├── DailyBriefCard.tsx
├── ActionItems.tsx
├── EmptyStateOnboarding.tsx
├── AILearningIndicator.tsx
├── NotificationSettings.tsx
├── ProfileHealthScore.tsx
├── QuickActions.tsx
├── TonightsBrief.tsx
├── StatsOverview.tsx
├── OverviewErrorBoundary.tsx
└── skeletons.tsx

app/actions/
├── overview.ts
├── daily-brief.ts
├── briefing.ts
├── ai-learning.ts
└── dashboard-bridge.ts

app/data/
├── overview.ts
└── locations.ts

lib/inngest/functions/
├── generate-daily-brief.ts
├── overview-automation.ts
├── send-daily-summary.ts
└── autonomous-agent.ts

lib/db/schema.ts

lib/ai/
├── config.ts
├── prompts/
│   ├── index.ts
│   └── context-builder.ts
└── autonomous/
    ├── index.ts
    ├── action-executor.ts
    └── monitors/

app/api/
├── chat/route.ts
└── inngest/route.ts
```

---

## Insights Tab Files

```
app/(dashboard)/dashboard/locations/[id]/insights/
├── page.tsx                    # Server Component - Entry point
├── insights-client.tsx         # Client Component - Main UI with tabs
├── error.tsx                   # Error Boundary
│
└── _components/
    ├── index.ts                # Barrel export
    ├── insights-header.tsx     # Header with period selector, actions
    ├── section-tabs.tsx        # Tab navigation
    ├── stats-cards.tsx         # Quick stats grid
    │
    ├── performance/
    │   ├── index.ts
    │   ├── performance-section.tsx
    │   └── performance-chart.tsx
    │
    ├── rank-tracking/
    │   ├── index.ts
    │   ├── rank-tracking-section.tsx
    │   ├── keywords-table.tsx
    │   └── geo-grid-card.tsx
    │
    └── competitors/
        ├── index.ts
        └── competitors-section.tsx

app/actions/
└── insights.ts                 # Server Actions (getQuickStats, etc.)

app/data/
└── insights.ts                 # DAL - Data Access Layer

hooks/
└── use-throttled-action.ts     # Rate limiting hook

messages/
├── en.json → insights.*        # English translations
└── ar.json → insights.*        # Arabic translations
```

---

## 🤖 AI System - Complete File Tree

```
lib/ai/
├── README.md                           # AI system documentation
├── TROUBLESHOOTING.md                  # Debugging guide
├── adapter.ts                          # AI SDK adapter
├── config.ts                           # AI configuration (models, etc.)
├── embeddings.ts                       # Vector embeddings generation
├── generate-reply.ts                   # Review reply generation
├── semantic-router.ts                  # Intent routing with embeddings
│
├── data/
│   └── intent-embeddings.json          # Pre-computed intent vectors
│
├── prompts/
│   ├── index.ts                        # Prompts barrel export
│   ├── core.ts                         # Core system prompts
│   ├── context-builder.ts              # Dynamic context injection
│   ├── helpers.ts                      # Prompt utilities
│   ├── owner-mode.ts                   # Dashboard chat prompts
│   ├── widget-mode.ts                  # Public widget prompts
│   ├── post-generator.ts               # Post generation prompts
│   ├── specialists.ts                  # Specialist agent prompts
│   └── tools-guide.ts                  # Tools usage instructions
│
├── tools/                              # AI Agent Tools (60+ tools)
│   ├── index.ts                        # Exports agentTools
│   ├── types.ts                        # Shared schemas & types
│   ├── reviews.ts                      # 21 review tools
│   ├── profile.ts                      # 9 profile tools
│   ├── analytics.ts                    # 8 analytics tools
│   ├── autonomous.ts                   # 6 autonomous action tools
│   ├── notifications.ts                # 5 notification tools
│   ├── competitors.ts                  # 4 competitor tools
│   ├── memory.ts                       # 3 memory tools
│   ├── predictions.ts                  # 3 prediction tools
│   └── posts.ts                        # 2 post tools
│
├── autonomous/                         # Autonomous Agent System
│   ├── index.ts                        # Main orchestrator
│   ├── action-executor.ts              # Executes pending actions
│   ├── anomaly-detector.ts             # Detects unusual patterns
│   └── monitors/
│       ├── review-monitor.ts           # New review detection
│       └── rating-monitor.ts           # Rating change alerts
│
├── memory/                             # AI Memory System
│   ├── index.ts                        # Memory CRUD operations
│   └── memory-injector.ts              # Injects memories into context
│
├── review-analysis/                    # Review Intelligence
│   ├── index.ts                        # Analysis orchestrator
│   ├── pattern-detector.ts             # Pattern recognition
│   └── response-strategies.ts          # Reply strategy selection
│
├── predictions/                        # Predictive Analytics
│   └── index.ts                        # Rating/trend predictions
│
└── competitive/                        # Competitor Analysis
    ├── index.ts                        # Competitor tracking
    └── google-places.ts                # Places API integration

app/api/chat/
├── route.ts                            # Main AI Chat API (uses agentTools)
└── public/
    └── route.ts                        # Public Widget Chat API

app/actions/                            # AI-Related Server Actions
├── ai-reply.ts                         # generateAIResponse
├── ai-description.ts                   # generateDescription
├── ai-learning.ts                      # AI learning stats
├── daily-brief.ts                      # Daily brief generation
├── posts.ts                            # generatePostContentAction
├── chat.ts                             # Chat history management
├── public-chat.ts                      # Public widget chat
├── embeddings.ts                       # Embedding operations
├── knowledge-base.ts                   # Knowledge base for AI
├── review-patterns.ts                  # Pattern analysis
├── predictions.ts                      # Prediction actions
└── analytics.ts                        # AI insights

components/agent/                       # AI Chat UI Components
├── chat-loading.tsx                    # Loading states
├── empty-chat-state.tsx                # Empty state UI
├── markdown-renderer.tsx               # AI response rendering
├── pending-approvals-banner.tsx        # Approval notifications
├── tool-message-renderer.tsx           # Tool call visualization
└── tool-ui/
    ├── action-list-card.tsx            # Action list display
    ├── post-preview-card.tsx           # Post preview
    └── reply-approval-card.tsx         # Reply approval UI

components/billing/                     # AI Access Control UI
├── index.ts
└── ai-upgrade-prompt.tsx               # Unified upgrade prompt

components/reviews/
└── ai-reply-dialog.tsx                 # AI reply generation dialog

components/locations/
└── ai-insights-banner.tsx              # AI insights display

app/(dashboard)/dashboard/locations/[id]/profile/components/
└── description-section.tsx             # AI description generator (integrated)

components/dashboard/overview/
├── AILearningIndicator.tsx             # AI learning progress
└── DailyBriefCard.tsx                  # Daily brief display

components/chat-widget/                 # Public AI Widget
├── index.ts
├── chat-widget.tsx                     # Main widget component
├── chat-window.tsx                     # Chat window
├── chat-messages.tsx                   # Message display
├── chat-input.tsx                      # User input
├── chat-header.tsx                     # Widget header
├── chat-bubble.tsx                     # Chat bubble trigger
├── typing-indicator.tsx                # AI typing indicator
├── quick-actions.tsx                   # Quick action buttons
├── contact-options.tsx                 # Contact alternatives
├── handoff-prompt.tsx                  # Human handoff
└── widget-provider.tsx                 # Widget context

app/(dashboard)/dashboard/locations/[id]/_components/chat/
├── index.ts
├── chat-header.tsx                     # Chat header
├── chat-messages.tsx                   # Message display
└── chat-sidebar.tsx                    # Chat history sidebar

hooks/
├── use-ai-access.ts                    # AI access error handling
└── use-ai-post-generator.ts            # Post generation hook

lib/inngest/functions/                  # Background AI Jobs
├── README-daily-brief.md               # Daily brief documentation
├── ai-processor.ts                     # AI processing queue
├── generate-daily-brief.ts             # Daily brief generation
└── send-daily-summary.ts               # Email summary sender

lib/
└── billing-gate.ts                     # checkAIAccess() - Free tier protection
```

### AI Protection Summary

| Feature        | Protection               | Location                            |
| -------------- | ------------------------ | ----------------------------------- |
| AI Chat        | `checkAIAccess(user.id)` | `app/api/chat/route.ts:717`         |
| AI Reply       | `checkAIAccess(user.id)` | `app/actions/ai-reply.ts:31`        |
| AI Description | `checkAIAccess(user.id)` | `app/actions/ai-description.ts:108` |
| AI Post        | `checkAIAccess(user.id)` | `app/actions/posts.ts:465`          |
| Daily Brief    | `checkAIAccess(user.id)` | `app/actions/daily-brief.ts:181`    |
| Autonomous     | `canUseAI(planId)`       | `lib/ai/autonomous/index.ts:268`    |
