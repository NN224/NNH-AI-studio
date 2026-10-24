# Glass is the default theme for the dashboard; `?theme=` only previews Paper and Night

Date: 2026-10-24. Decided by: the owner, after the readiness audit
(`.scratch/design-system/dashboard-audit-2026-10-24.md`).

## Decision

- Every dashboard route (`app/(dashboard)/**`) renders with `data-theme="glass"` and
  `data-mode="light"` on `<html>`, set on the server so there is no flash and no dependency on
  a URL parameter. The old dark dashboard look is no longer a mode of the product.
- `?theme=paper` and `?theme=night` keep working as owner previews on any page. `?theme=glass`
  is accepted and does nothing (it is the default).
- No dark mode for now. There are no users yet; Night stays a preview candidate only. When a
  dark mode is wanted later it is a token file change (`styles/tokens/themes.css`), not a redesign.
- Public (marketing) pages, auth and onboarding: superseded the same day by
  `2026-10-24-one-look-site-wide.md` (glass everywhere).

## Why

Glass was only visible by typing a URL parameter and every in-app link dropped it, so no page
could be judged by using the app. Keeping two looks alive doubles every component and every check
for a product nobody uses yet.

## How to apply

Agents follow `.scratch/design-system/glass-rollout-briefs.md`: brief A (turn glass on) lands
first, then brief B (shared fixes), then one brief C per dashboard tab.
