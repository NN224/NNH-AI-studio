# TODO.md - Tasks & Roadmap

> **Current active tasks, bug fixes, and future roadmap.**

## 🎯 Current Focus: Bug Fixes & Stability

### 🛠️ High Priority Fixes (from `todo.md` & `tofix.md`)

- [ ] **Chat System**: Export `UIMessage` interface in `chat-messages.tsx`.
- [ ] **Chat System**: Remove unused `locationId` in `chat-sidebar.tsx`.
- [ ] **Chat System**: Add `type="button"` to chat selection buttons to prevent form submission.
- [ ] **Chat System**: Fix immediate dialog closure in `handleDeleteAll`.
- [ ] **Accessibility**: Make competitor place items keyboard-accessible in `add-competitor-dialog.tsx`.
- [ ] **Accessibility**: Add `aria-label` to delete buttons in `competitor-card.tsx`.
- [ ] **Performance**: Fix infinite fetch loop in `competitors-section.tsx`.
- [ ] **Performance**: Implement `AbortController` in `fetchData` for `performance-section.tsx`.
- [ ] **Security**: Add `Secure` flag to locale cookies in `lib/i18n/locale.ts`.
- [ ] **Code Quality**: Consolidate duplicate `SelectedReview` interface into shared types.
- [ ] **Code Quality**: Memoize render loop handlers in `reviews/page.tsx`.

### 🚀 Roadmap - Ultimate 2026 Features

- [ ] **Insights Engine V3**: Full implementation of the new analytics engine.
- [ ] **Frontend Overview Page**: Complete UI redesign for the main dashboard.
- [ ] **Advanced AI Agents**: Autonomous agents for review management.

---

## ✅ Completed Tasks

- [x] **Consolidation**: Move all documentation to `.ai-docs/`.
- [x] **Manus Skill**: Create specialized skill for NNH AI Studio.
- [x] **Daily Briefing System**: Implemented 8-hour cycle and DB persistence.

---
_Last updated: Jan 28, 2026_
