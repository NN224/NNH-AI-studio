# Design system: one place for every colour, font, size, radius and shadow

Status: ready-for-human (glass kit approved 2026-10-24; dashboard readiness audit in
`dashboard-audit-2026-10-24.md`; owner decides how glass turns on, then page briefs follow)

Decision: `docs/decisions/2026-10-23-design-system.md`.

## Measured on 2026-10-23 (583 files in app/, components/, lib/, hooks/)

- Already reading theme variables: about 1,430 uses in 193 files.
- Hardcoded greys (`zinc-*`, `gray-*`, ...): about 1,950 uses in 185 files.
- Hardcoded orange (`orange-*`): 160 uses in 48 files.
- Hex colours in code (`#ff6b00`, `#020202`, ...): 231 uses in 46 files.
- White or black with opacity (`bg-white/5`, ...): 293 uses in 83 files.
- Ad-hoc text sizes (`text-[13px]`): 207. Seven different corner radii in use.
- Raw `<button>` elements instead of `components/ui/button`: 54 files.
- Status colours (green, red, amber, ...) stay as they are unless they are brand colours.

## Phases

1. Define tokens (lead): `styles/tokens/colors.css`, `typography.css`, `spacing.css`,
   `radius.css`, `shadows.css`, imported by `app/globals.css` (Tailwind 4 `@theme`).
   Role names (page, surface, raised, border, text, text-muted, action, success, warning,
   danger). Values equal today's look exactly. Dark only for now; names ready for a light look.
2. Convert with no visible change, marketing pages first, then the dashboard: hardcoded
   colours, sizes and radii to tokens; raw buttons to `components/ui/button`.
3. Guard: a check in `scripts/ultimate-check.sh` that fails on new hardcoded colours.
4. Verify: screenshots of the main pages before and after each batch, compared side by side.
5. Only then: the owner chooses the new look, changed in the token files.

## Class mapping (no visible change)

- Greys: `zinc-950` to `ui-1`, `900` to `ui-2`, `800` to `ui-3`, `700` to `ui-4`, `600` to `ui-5`,
  `500` to `ui-6`, `400` to `ui-7`, `300` to `ui-8`, `200` to `ui-9`, `100` to `ui-10`, `50` to `ui-11`.
  `white` to `ui-12`. Hex `#020202` to `ui-0`. `black` stays (overlays).
- Orange: `orange-200..600` to `brand-200..600` (same OKLCH values as Tailwind 4's orange); `#ff6b00` to `primary`, `#ff8c00` to `accent`.
- Text: `text-[9px]` to `text-3xs`, `[10px]` to `text-2xs`, `[11px]` to `text-caption`,
  `[15px]` to `text-md`.
- Not converted on purpose: `components/marketing/hero-v2/phone-scene.tsx` (a drawing of
  Google's own app, keeps Google's colours); email HTML, OG images, PDFs and canvas code (they
  render outside the site CSS); brand logos (Google G).
- Later, for a light look: places where white must stay white whatever the theme (text on
  photos) need a fixed colour instead of `ui-12`.

## Progress

- 2026-10-23: plan agreed; owner said go.
- 2026-10-23: phase 1 done. `app/globals.css` (893 lines) split into `styles/tokens/*` and
  `styles/*.css`; scales `ui-0..12` and `brand-200..600` added; dashboard border overrides
  mirrored for the new names. Verified: 12 public pages, desktop and mobile, pixel-identical
  before and after (ImageMagick compare, 0 changed pixels). Dashboard not compared yet.
- 2026-10-23: phase 2 batch 1 done: public pages, marketing components, chat widget, changelog
  (about 960 replacements in 42 files). Off-scale near-blacks (#0a0a0c, #18191b, #050505,
  #0a0a0a) moved to the nearest `ui` step; the changelog's own greys (#0c0c0c, #222, #333,
  #666, #a0a0a0, #1a1a1a) moved to `ui` steps, a slight shade shift on /changelog only.
  Verified: 19 public pages, desktop and mobile, compared with live nnh.ae: identical except
  /changelog (the shade shift above) and /status (live incident data, not styling).
- 2026-10-23: phase 3 started early: `scripts/check-design-tokens.sh` (run by
  `scripts/ultimate-check.sh`) blocks hardcoded colours in converted folders.
- 2026-10-23: phase 2 batch 2 done (dashboard, onboarding, auth, blog, shared components):
  about 2,110 uses in 152 files. New tokens: `brand-950`, `social-*` (other companies' logo
  colours). `cn()` in `lib/utils.ts` now knows the new text sizes (without it, `text-caption`
  was read as a colour and badges lost their colour; test `tests/unit/cn-design-tokens.test.ts`).
  Guard widened to `app/`, `components/`, `hooks/`. Verified against live nnh.ae with a test
  session: 12 dashboard pages identical except inside photos (image compression), plus the
  19 public pages again.

## Buttons (owner asked 2026-10-23 to unify them now; visible change accepted)

One component, `components/ui/button.tsx`, with these kinds:

- `default` orange main action; `neutral` white filled action; `outline` bordered;
  `destructive` red; `ghost` icon or quiet filled-on-hover (hover is now grey, not orange);
  `link` orange text; `quiet` grey text; `chip` toggle pill (`aria-pressed` = selected);
  `row` full-width clickable row.
- Sizes: `xs` 28px, `sm` 32px, `default` 36px, `lg` 40px, `icon-xs/icon-sm/icon/icon-lg`,
  `auto` (no height or padding).
- Links that look like buttons use `<Button asChild><Link/></Button>`.

## Progress (buttons)

- 2026-10-23: other grey hues (`gray`, `neutral`, `slate`, `stone`) mapped to the `ui` scale in
  owner diagnostics, semantic search and feature-pair. Button kinds added. 98 raw buttons in
  53 files plus button-looking links sent to five helpers.
- 2026-10-23: buttons done. Every button in `app/` and `components/` uses `Button` (only
  `components/ui/` and the two Google drawings render a raw `<button>`); links that look like
  buttons use `Button asChild`. The guard now also fails on a raw `<button>`. Lead fixes after
  review: missing imports in five location-tab files, the last 10 raw buttons (reviews and
  tag input), the chat launcher (had become white with a white icon), the chat send button
  (orange again when it can send), Google sign-in as `outline`. Checked by screenshots of 5
  public pages and 9 dashboard pages; not pixel-compared because the look changed on purpose.

## Still open

- `components/reviews/live-mobile-preview.tsx` (a drawing of Google's review page) uses `ui-*`
  tokens; with a light look it must use fixed colours like `phone-scene.tsx`.
- Status colours (green, red, amber, blue) are still Tailwind names, not tokens.
