# Dashboard readiness audit for the glass theme (2026-10-24)

Status: ready-for-human (the owner reads this before agents get the per-page briefs)

Scope: can the glass kit (`/preview/design/kit?theme=glass`, rules in
`docs/decisions/2026-10-24-button-variants-and-glass-rules.md`) be applied to the 26 dashboard
routes without surprises? Measured in code (grep over `app/(dashboard)` and `components/`) and
live on `localhost:5050` with the test venue: locations list, location overview, location
reviews and location settings, each loaded directly with `?theme=glass`.

## Verified OK (no work needed)

- `scripts/check-design-tokens.sh` passes: no raw colours, no raw `<button>` in `app/`, `components/`.
- `npx tsc --noEmit` clean. `Button` has exactly four variants; the 32 remaining `variant="secondary"`
  are all on `Badge`, which still has that variant.
- `styles/tokens/themes.css` inverts the whole `ui-0..12` scale for paper/glass, `data-mode="light"`
  switches off the 64 `dark:` variants, shadows are softened.
- The dashboard header (`components/layout/header.tsx`) is already glass: fixed, 80% surface,
  `backdrop-blur-xl`.
- Live under glass, the four pages above render as a coherent light UI; no white-on-white text.
- Location settings (`locations/[id]/settings`): 6 `Card`s, 0 hand-built boxes. The model page.

## Problems, ranked

1. **The theme exists only as a URL parameter.** `app/layout.tsx` reads `?theme=` in an inline
   script; every in-app link drops it, nothing stores it, nothing makes it default. Until glass
   is the default (or at least a cookie), no page can be judged by clicking through the app.
2. **Hand-built boxes instead of `Card`: 73 uses in 53 dashboard files** (96 / 69 including
   marketing, auth and blog, which are out of scope here). Live: overview has 8 boxes (radius
   16px) and 0 `Card`s; reviews 2 boxes, 0 `Card`s. The glass rules (one radius, one elevation)
   hang on `data-slot="card"`, so these pages do not get them. Controls on location settings
   already mix radii: 12px (12), 8px (4), 10px (1), pill (1).
   Heaviest folders: account settings `dashboard/settings/_components` (6), posts (4+2),
   attributes (4), chat tool-ui (4), locations list (3), brand-dna (2), reply-flow (4), profile (2).
3. **Tokens the light theme does not override.** `text-brand` (30 uses) resolves to
   `rgb(255,140,0)`: the active tab in `tabs-navigation.tsx` (line 186) measures 2.3:1 on white
   on every location page; the same file hard-codes `rgba(249,115,22,0.1)` in a shadow.
   `--destructive` stays `239 68 68` (3.8:1); `glass-surfaces.css` fixes it only for
   `Button variant="destructive"`, not for `text-destructive` elsewhere.
4. **Other contrast failures that repeat** (on white): helper text `text-ui-5`
   (`rgb(165,173,186)`) 2.3:1, `ui-5` is not a text colour on light; inline links `text-primary`
   3.1:1; header version pill 1.8:1 and avatar initial on grey 2.5:1 (decorative, low priority).
5. **Status colours are raw Tailwind names tuned for a dark page: 870 uses.** Top: `text-red-400`
   (74), `text-amber-400` (64), `text-emerald-400` (41), `text-amber-300` (21). The `-400` and
   `-300` shades fail on white. They need tokens (`success`, `warning`, `danger`, `info`, each
   with text / bg / border) whose light values pass, then one mapping pass.
6. **Mobile sidebar is not glass.** `components/ui/sheet.tsx` emits no `data-slot`, so the
   floating-layer rule (`[data-slot="dialog-content"]`) never reaches it. One attribute fixes it.
7. **RTL: physical direction classes still in use: 90** (`mr` 46, `right` 17, `left` 13, `ml` 6,
   `pl` 5, `pr` 2, `border-l` 1) against 150 logical (`ms/me/ps/pe/start/end`). Icon gaps and
   absolute-positioned icons sit on the wrong side in Arabic. The kit was only checked in LTR.
8. **Fixed white / black leftovers** in dashboard + components: `text-white` 8, `bg-black` 26,
   `bg-black/*` 18, `border-white/*` 15, `bg-white` 5, plus 3 files with white text on orange
   (`notifications-dropdown.tsx`, `severity-config.tsx`, `review-card-compact.tsx`). Overlays
   may stay black; the rest must be reviewed under light.
9. **More than one orange per view.** Overview: orange top border on the hero card, an orange
   priority pill, the orange CTA and an orange icon tile. The decision says one accent per view.
10. **Dead `dark:` variants (64)**: harmless under `data-mode="light"`, noise once Night is dropped.

## Order of work (proposed)

1. Decide and implement how glass turns on: default for everyone, `?theme=` kept only for
   paper/night previews. One agent, `app/layout.tsx` + `theme-provider.tsx`. Nothing else
   can be verified by clicking until this lands.
2. Shared fixes, one agent, before any page: light values for `brand`, `destructive` and a
   `text-muted` role at 4.5:1 (replacing `ui-5` as text); status colour tokens and the mapping
   of the 870 uses; `data-slot` on the sheet; RTL sweep of the 90 physical classes; the 3
   white-on-orange spots; `text-primary` links darkened.
3. Per page, one agent per tab, following the kit: hand-built boxes to `Card`, one accent,
   radius from `--radius` only. Order: locations list, overview, reviews, posts, profile,
   account settings, insights, media, attributes, audit, assistant, owner pages. Location
   settings only needs the shared fixes.
4. Each page is done when: screenshot at desktop and 375px in Arabic and English; the
   contrast scan reports 0 text below 4.5:1; 0 hand-built boxes; the page is reached by
   clicking from the locations list with glass on.

## Not checked

- Keyboard focus rings on the light theme.
- Dialogs, menus and selects live under glass (the floating-layer blur rule).
- Owner diagnostics pages (`/dashboard/owner/*`): grep only, not loaded.
- Night theme: not loaded; its tokens exist but nothing was verified.
- Which element on location settings produced the 3.8:1 red (a non-button `text-destructive`).
