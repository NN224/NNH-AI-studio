# Button variants reduced to four; glass theme rules

Date: 2026-10-24. Decided by: the owner (design pass brief for the component kit, glass theme).

## Decision
- `Button` has four looks: `default` (primary), `outline`, `ghost`, `destructive`.
  Removed: `secondary`, `neutral` (now `outline`), `link`, `quiet`, `row` (now `ghost`; rows add
  their layout classes at the caller), `chip` (now `outline` with `aria-pressed`), `danger` (now
  `destructive`). A selected toggle is `outline` with `aria-pressed="true"`, not a filled button.
- `destructive` is red text and border, filled red only on hover.
- Glass theme (`styles/glass-surfaces.css`): one radius (`--radius`, 0.75rem) for cards, buttons,
  fields and badges; one card elevation (hairline border plus one soft shadow); two font weights
  (medium and bold map to 600); one orange accent per view (the main action); the selected toggle
  gets a 2px orange underline; 1px lift on hover, 150ms; blur only on floating layers (menus,
  popovers, selects, dialogs), content cards stay solid.
- Primary button text uses `--primary-foreground` (dark): 7.8:1 and 5.9:1 on the two orange
  stops. White failed (2.4:1).
- Light theme candidates force next-themes to light (`components/theme-provider.tsx`), so the
  `dark` class no longer sits on `<html>` under `?theme=paper|glass`. Glass has no dark mode;
  the dark candidate is Night.

## Replaces
The glass card choice "B. Float" (2026-10-24, in `.scratch/design-system/research-2026-10-23.md`).
