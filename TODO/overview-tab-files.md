# Overview Tab Files

## Main Components (15 files)

### Page & Client

- `app/(dashboard)/dashboard/locations/[id]/overview/page.tsx`
- `app/(dashboard)/dashboard/locations/[id]/overview/overview-client.tsx`

### Components

- `app/(dashboard)/dashboard/locations/[id]/overview/_components/overview-content.tsx`
- `app/(dashboard)/dashboard/locations/[id]/overview/_components/overview-header.tsx`
- `app/(dashboard)/dashboard/locations/[id]/overview/_components/overview-sidebar.tsx`
- `app/(dashboard)/dashboard/locations/[id]/overview/_components/ActionItems.tsx`
- `app/(dashboard)/dashboard/locations/[id]/overview/_components/CompactProfileHealth.tsx`
- `app/(dashboard)/dashboard/locations/[id]/overview/_components/DailyBriefCard.tsx`
- `app/(dashboard)/dashboard/locations/[id]/overview/_components/LocationInfoCard.tsx`
- `app/(dashboard)/dashboard/locations/[id]/overview/_components/MetricsStrip.tsx`
- `app/(dashboard)/dashboard/locations/[id]/overview/_components/NarrativeHero.tsx`
- `app/(dashboard)/dashboard/locations/[id]/overview/_components/NotificationSettings.tsx`
- `app/(dashboard)/dashboard/locations/[id]/overview/_components/OverviewErrorBoundary.tsx`
- `app/(dashboard)/dashboard/locations/[id]/overview/_components/SmartSuggestions.tsx`
- `app/(dashboard)/dashboard/locations/[id]/overview/_components/skeletons.tsx`

---

## Data & Actions

- `app/data/overview.ts` - Data fetching layer
- `app/actions/overview.ts` - Server actions

---

## Tests

- `tests/unit/overview-logic.test.ts`
- `tests/integration/overview-ownership.test.ts`
- `tests/e2e/overview-tab.spec.ts`

---

## Files Using Overview Components

- `app/(dashboard)/dashboard/settings/settings-client.tsx` - Imports `NotificationSettings`

---

## Key Dependencies (used by overview)

- `app/data/locations.ts` - `getLocation`, `LocationDetail` type
- `app/actions/ai-learning.ts` - `learnFromEdit`
- `app/actions/notification-settings.ts` - `updateNotificationSettings`
- `lib/utils/health-score.ts` - `calculateHealthScore`
- `lib/google/types/performance.ts` - `PeriodComparison` type
- `lib/config/subscription-plans.ts` - `PlanId` type
- `components/agent/pending-approvals-banner.tsx` - `PendingAction` type

---

## Related Files (Reference overview)

- `app/(dashboard)/dashboard/locations/[id]/page.tsx` - Main location page
- `app/(dashboard)/dashboard/locations/[id]/loading.tsx` - Loading state
- `app/(dashboard)/dashboard/locations/[id]/error.tsx` - Error boundary
- `app/(dashboard)/dashboard/locations/[id]/_components/tabs-navigation.tsx` - Tab navigation
- `app/actions/daily-brief.ts` - Daily brief actions
- `messages/en.json` - English translations
- `messages/ar.json` - Arabic translations
