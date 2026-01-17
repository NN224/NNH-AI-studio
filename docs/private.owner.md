# Private Owner Notes

## Drizzle Commands

```bash
npx drizzle-kit generate
npx drizzle-kit push
npx drizzle-kit studio
```

## Useful Commands

```bash
pnpm dev:full
pnpm validate:system
pnpm check-all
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
