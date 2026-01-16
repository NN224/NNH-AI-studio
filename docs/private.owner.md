# Private Owner Notes

## Drizzle Commands

```bash
npx drizzle-kit generate
npx drizzle-kit push
```

---

# Overview Feature - All Related Files

## 1. Pages & Layout

```
app/(dashboard)/dashboard/locations/[id]/
├── page.tsx
├── overview-client.tsx
├── layout.tsx
├── loading.tsx
├── error.tsx
└── _components/
    ├── index.ts
    ├── tabs-navigation.tsx
    ├── location-header.tsx
    ├── compact-footer.tsx
    └── system-status.tsx
```

## 2. Server Actions & Data

```
app/
├── actions/
│   └── overview.ts
└── data/
    └── overview.ts
```

## 3. UI Components

```
components/dashboard/overview/
├── index.ts
├── StatsOverview.tsx
├── DailyBriefCard.tsx
├── ActionItems.tsx
├── EmptyStateOnboarding.tsx
├── AILearningIndicator.tsx
├── NotificationSettings.tsx
├── OverviewErrorBoundary.tsx
└── skeletons.tsx
```

## 4. Background Jobs

```
lib/inngest/functions/
└── overview-automation.ts
```

## 5. Shared Utilities

```
lib/
├── constants.ts
├── errors.ts
└── logger.ts
```
