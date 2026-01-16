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
