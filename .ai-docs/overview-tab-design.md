# Overview (AI Assistant) Tab – Design Review & Suggestions

## Current structure

- **Layout**: Two-column (main content left, sidebar right). Sidebar is desktop-only (`hidden lg:flex`).
- **Main content order**: Pending Approvals Banner → Daily Brief Card (if drafts) → Profile Health + Tonight's Brief (2-col grid) → Quick Actions → Chat Interface.
- **Sidebar order**: Chat History → Action Items (STANDARD / pending drafts & posts) → Learning Progress → Notification Settings.

## What works well

- **Visual hierarchy**: Profile Health and Tonight's Brief are equal weight in the top grid; Quick Actions are a single row; Chat is the main focus below. Order is logical.
- **Card consistency**: Cards use `border-white/5` or `border-brand/20`, `rounded-2xl`, `backdrop-blur-xl`, and subtle gradients. Brand (orange) and indigo/violet/emerald accents are used consistently.
- **Quick Actions**: Create Post (violet), Reviews (amber), Insights (emerald) with icons and optional badge. Clear affordance and good contrast.
- **Upgrade CTA**: When `!features.ai`, the chat area shows locked quick actions and a bottom CTA (Upgrade for AI). Placement inside the chat card keeps the CTA contextual.
- **Responsive**: Sidebar hidden on mobile; chat header shows history controls on mobile. Main content uses `gap-4` / `gap-6` and `p-4 lg:p-6`.

## Design suggestions

### 1. **Quick Actions label**

- Code uses `weekly_report` but links to `/insights`. If the UI label is "Insights", ensure the translation key (e.g. `quick_actions.weekly_report`) resolves to "Insights" or add a dedicated `insights` key so intent matches the destination.

### 2. **Number and date formatting**

- **Tonight's Brief / any numeric goals**: Use `Intl.NumberFormat(locale)` for all user-visible numbers (e.g. targets, counts) so decimals and thousands match the user locale (e.g. 25,000.00 vs 25.000,00). Avoid mixing formats in the same view.
- **Notification time**: Already uses `Intl.DateTimeFormat(locale, { hour, minute })` in NotificationSettings — keep this pattern elsewhere.

### 3. **Sidebar on large desktops**

- Sidebar is fixed `lg:w-96`. On very wide screens, consider:
  - Optional collapsible sections (e.g. Learning Progress, Notification Settings) so users can focus on Chat + Action Items, or
  - A max-width on the main content column (e.g. `max-w-4xl`) so the chat and cards don’t stretch too wide and stay readable.

### 4. **Learning Progress empty state**

- At "~ 0%" and "Understanding of Client 0%", add a short line like "Start chatting with the assistant to build your profile" (or use an existing i18n key) so the empty state is encouraging rather than blank.

### 5. **Notification Settings copy**

- Labels like "Urgent Insights Alerts (20% lower)" can be ambiguous. If "20% lower" means a threshold (e.g. alert when metric drops 20%), add a tooltip or helper text: e.g. "Alert when a metric drops by 20% or more."

### 6. **Upgrade bar prominence**

- The upgrade CTA inside the chat card is appropriate. If you ever show a second, page-level "Unlock AI Assistant" bar, consider:
  - One primary CTA (e.g. inside chat only) to avoid repetition, or
  - A dismiss-for-session option so returning users aren’t nagged every time.

### 7. **Accessibility**

- **Focus order**: Ensure keyboard flow is main content → sidebar (or vice versa) and that Quick Action links and sidebar buttons are in a logical tab order.
- **Focus visibility**: Quick Action buttons and sidebar toggles should have a clear focus ring (e.g. `focus-visible:ring-2 focus-visible:ring-brand`).
- **Chat input**: When the upgrade CTA is shown, ensure the next focusable element after the CTA button is predictable (e.g. "Skip to Chat History" or back to main content).

### 8. **Profile Health and Tonight's Brief balance**

- On small `md` viewports the two cards stack; on `md` and up they sit side by side. If one card is much taller (e.g. many health items), consider `items-start` on the grid so the shorter card doesn’t stretch, or a min-height so the shorter card doesn’t look undersized.

### 9. **Pending Approvals Banner**

- OverviewHeader shows pending review actions. If the count is 0, the banner is hidden. Consider a lightweight, non-intrusive summary line (e.g. "All caught up" or "No pending actions") when count is 0 so the layout doesn’t jump when going from 1 → 0.

### 10. **Error boundaries**

- OverviewContent wraps ChatInterface in OverviewErrorBoundary; OverviewSidebar wraps ActionItems and (indirectly) learning/settings in OverviewErrorBoundary. Good. Ensure each boundary shows a clear, translated message and a "Try again" or "Reload" action.

---

## Quick reference: main components

| Area           | Component(s)                                                        | Notes                                    |
| -------------- | ------------------------------------------------------------------- | ---------------------------------------- |
| Pending banner | OverviewHeader                                                      | Pending review actions                   |
| Daily brief    | DailyBriefCard                                                      | Shown only when there are pending drafts |
| Top grid       | ProfileHealthScore, TonightsBrief                                   | 2-col grid, equal width                  |
| Quick actions  | QuickActions                                                        | Create Post, Reviews, Insights (links)   |
| Chat           | ChatInterface → ChatHeader, ChatMessages, EmptyChatState            | Upgrade CTA when !features.ai            |
| Sidebar        | ChatSidebar, ActionItems, AILearningIndicator, NotificationSettings | Desktop only, w-96                       |

---

## Optional next steps

1. Audit Quick Actions and Insights tab for consistent use of "Insights" vs "Weekly report" in copy and keys.
2. Add a single helper (e.g. `formatLocaleNumber(value, locale)`) and use it for all numeric targets/counts in Overview.
3. Add one line of empty-state copy for Learning Progress and, if needed, a tooltip for "Urgent Insights Alerts (20% lower)".
4. Confirm focus order and focus-visible styles on Quick Actions and sidebar controls.
