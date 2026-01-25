# 🗺️ Technical Roadmap: Overview Tab Consolidation & Testing

## 1. Project Context & Goals

- **Objective:** Audit, consolidate, and establish a full-stack testing framework for the "Overview Tab".
- **Current State:** Monolithic client components and fragmented domain logic.

## 2. Component Inventory & Consolidation Plan

### Current Fragments

- Frontend: `app/(dashboard)/dashboard/locations/[id]/overview-client.tsx`, `components/dashboard/overview/*`
- Backend: `app/data/overview.ts`, `app/actions/daily-brief.ts`, `app/actions/chat.ts`
- Automation: `lib/inngest/functions/overview-automation.ts`

### Unified Directory Structure (Proposed)

```text
app/(dashboard)/dashboard/locations/[id]/
├── overview/
│   ├── page.tsx                    # RSC Entry
│   ├── overview-client.tsx         # Refactored Orchestrator
│   └── _components/                # Feature-specific components
└── _components/chat/               # Shared Chat System
```

## 3. Execution Strategy

### Phase 1: Mapping & Consolidation

- Map data flow: DB -> Data Layer (`app/data/overview.ts`) -> RSC -> Props.
- Extract domain components from `overview-client.tsx`.
- Refactor Chat system into a shared location.

### Phase 2: Testing Framework Implementation

- **Unit Tests:** Focus on utility functions in `app/actions/daily-brief.ts` and UI state logic.
- **Integration Tests:** Verify Server Actions and Data Layer interaction with ownership checks.
- **E2E Tests:** Implement Playwright journeys for onboarding and daily brief interaction.

### Phase 3: Quality & Security Audit

- **Static Analysis:** Run SonarQube to identify issues like S2486 (empty catch blocks) and enforce type safety.
- **Security Audit:** Verify RLS (Row Level Security) on `chats` and `messages` tables.

### Phase 4: UI/UX Consistency

- Verification checklist using `components.json`.
- Implementation of `Skeleton` loaders for better perceived performance.

## 4. Best Practices for System Integrity

- **Atomicity:** Perform refactoring in small, verifiable PRs.
- **Server-First Data:** Keep data fetching in Server Components where possible.
- **Error Boundaries:** Use localized Error Boundaries for complex widgets.
- **Optimistic Updates:** Use `useOptimistic` for all user actions (approvals/deletes).
