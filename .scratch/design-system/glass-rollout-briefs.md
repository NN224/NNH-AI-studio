# Glass rollout: agent briefs

Status: ready-for-human (A, B and C for all 12 dashboard tabs done 2026-10-24; owner tests DEV; Brief D shared-component round pending)

Decision: `docs/decisions/2026-10-24-glass-default-for-dashboard.md`. Findings behind every item:
`dashboard-audit-2026-10-24.md`. Rules: `docs/decisions/2026-10-24-button-variants-and-glass-rules.md`,
`AGENTS.md` (Arabic to the owner, English in code and docs, files under 400 lines, no new
top-level files, never commit). Verify in the browser on `localhost:5050` with the test venue,
in Arabic and English, desktop and 375px. Report what was verified in the app, what by tests,
and what not at all.

## Shared check: paste in DevTools on a finished page (or `page.evaluate` in Playwright)

```js
const cs = (e) => getComputedStyle(e),
  L = (c) => {
    const [r, g, b] = c
      .match(/\d+(\.\d+)?/g)
      .map(Number)
      .slice(0, 3)
      .map((v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
const R = (a, b) => {
  const x = L(a),
    y = L(b);
  return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(1);
};
const bg = (e) => {
  for (; e && e !== document.documentElement; e = e.parentElement) {
    const b = cs(e).backgroundColor;
    if (b && !/, 0\)$|\/ 0\)$/.test(b)) return b;
  }
  return cs(document.body).backgroundColor;
};
const low = [
  ...document.querySelectorAll(
    "p,span,a,button,h1,h2,h3,h4,div,td,th,label,li",
  ),
]
  .filter(
    (e) =>
      !e.children.length && e.textContent.trim().length > 1 && e.offsetWidth,
  )
  .map((e) => {
    const c = cs(e).color,
      b = bg(e);
    return /\//.test(c + b)
      ? null
      : {
          t: e.textContent.trim().slice(0, 30),
          r: R(c, b),
          big: parseFloat(cs(e).fontSize) >= 24,
        };
  })
  .filter((x) => x && x.r < (x.big ? 3 : 4.5));
const boxes = [...document.querySelectorAll("div")].filter((d) => {
  const s = cs(d);
  return (
    s.borderStyle === "solid" &&
    parseFloat(s.borderTopWidth) > 0 &&
    parseFloat(s.borderRadius) >= 8 &&
    d.offsetHeight > 60 &&
    !d.closest("[data-slot=card]")
  );
});
({
  theme: document.documentElement.dataset.theme,
  lowContrast: low,
  handBuiltBoxes: boxes.length,
  radii: [
    ...new Set(
      [
        ...document.querySelectorAll(
          "button,[data-slot=card],input,[data-slot=badge]",
        ),
      ].map((e) => cs(e).borderRadius),
    ),
  ],
});
```

Done means `lowContrast` is empty, `handBuiltBoxes` is 0 and `radii` has one value (plus `9999px`
only where a pill is intended).

## Brief A: glass on by default for the dashboard (one agent, lands first)

Files: `middleware.ts`, `app/layout.tsx`, `components/theme-provider.tsx`, `app/providers.tsx`,
`styles/dashboard-borders.css`.

1. In `middleware.ts` add a request header `x-pathname` with the pathname (keep every existing
   rule). In `app/layout.tsx` read it with `headers()`; when it starts with `/dashboard`, render
   `<html data-theme="glass" data-mode="light">` on the server. No client script decides the default.
2. Keep the inline preview script, but only for `paper` and `night`: it sets `data-theme` and
   `data-mode` when the parameter is one of those two; `glass` and anything else do nothing.
   Update the comment above it.
3. `components/theme-provider.tsx` already forces next-themes to light when `data-mode="light"`.
   Make sure it reads the server attribute on first render (no `dark` class flash on `<html>`,
   check the first paint with network throttling in DevTools).
4. `styles/dashboard-borders.css` (`body.dashboard-theme ...`) was written for the dark look.
   Under `[data-mode="light"]` its border overrides must not apply, or must be re-pointed to the
   light tokens. Decide by loading the locations list and overview; keep the smaller change.
5. Done when: typing `localhost:5050/dashboard/locations` with no parameter shows the glass look;
   clicking through to overview, reviews, posts, settings keeps it; `?theme=night` still
   previews Night on the kit page and on a dashboard page; `/` (marketing) is unchanged;
   `npx tsc --noEmit -p .`, `npx eslint . --quiet`, `npx jest` pass. Add a unit test for the
   header-to-attribute rule if the logic sits in a pure helper (keep it under 50 lines).

## Brief B: shared fixes before any page (one agent, after A)

Files: `styles/tokens/themes.css`, `styles/tokens/colors.css`, `styles/glass-surfaces.css`,
`components/ui/sheet.tsx`, `components/ui/button.tsx` (destructive), and the files each grep names.

1. Light values in `themes.css` for paper/glass: `--brand` (today `255 140 0`, 2.3:1 on white)
   to a shade that passes 4.5:1 as text; `--destructive` (today `239 68 68`, 3.8:1) to about
   `185 28 28`, then drop the per-button override in `glass-surfaces.css` if it becomes redundant;
   a `--text-muted` role at 4.5:1 or better. Replace `text-ui-5` and `text-ui-6` used as text in
   `app/(dashboard)` and `components/` with the muted role (grep, then eyeball each).
2. Status colours: add tokens `success`, `warning`, `danger`, `info`, each with `text`, `bg`,
   `border` values for both light and dark in `colors.css` / `themes.css`; map the 870 raw uses
   (`text-red-400`, `text-amber-400`, `text-emerald-400`, `bg-amber-500`, ...) to them with one
   sed-style pass per colour, then widen `scripts/check-design-tokens.sh` to block the raw names.
   Keep Google's own colours in the two phone-scene drawings and `live-mobile-preview.tsx`.
3. `components/ui/sheet.tsx`: add `data-slot="sheet-content"` and include it in the floating-layer
   selector of `glass-surfaces.css`, so the mobile sidebar is glass.
4. `tabs-navigation.tsx`: active tab uses the new brand value; replace the hard-coded
   `rgba(249,115,22,0.1)` shadow with a token-based one or remove it (the kit uses a 2px underline
   for the selected state, prefer that).
5. RTL sweep of the 90 physical direction classes in `app/(dashboard)` and `components/layout`,
   `components/reviews`, `components/locations`: `ml`/`mr` to `ms`/`me`, `pl`/`pr` to `ps`/`pe`,
   `left-`/`right-` to `start-`/`end-`, `border-l` to `border-s`, `rounded-l/r` to `rounded-s/e`,
   `text-left/right` to `text-start/end`. Skip the two Google drawings. Check 3 pages in Arabic.
6. The three white-on-orange spots (`notifications-dropdown.tsx`, `severity-config.tsx`,
   `review-card-compact.tsx`): text to `text-primary-foreground`. Inline `text-primary` links:
   use the new brand or `text-foreground underline`.
7. Done when: the shared check on locations list, overview, reviews and location settings
   reports no `lowContrast` entries from shared pieces; the guard script passes with the widened
   rules; tsc, eslint, jest pass; screenshots of the four pages in Arabic and English attached.

## Brief C (template): one dashboard tab (one agent per tab, after B)

Tab order: locations list, overview, reviews, posts, profile, account settings, insights, media,
attributes, audit, assistant, owner pages. Location settings only needs B.
Scope: the tab's `_components` folder (and `components/<area>/` pieces it alone uses). Never
another page's `_components`. Keep every string in `messages/*.json`; delete what becomes unused.

1. Every hand-built box (`div` with `rounded-*` + `border`) becomes `Card` (`size="compact"`
   for a single padded box); every list of such boxes uses the same `Card`. No custom radius,
   shadow or border on them.
2. One orange per view: the main action. Other orange (top borders, icon tiles, pills, counts)
   goes neutral or to a status token. Selected toggles are `outline` + `aria-pressed`.
3. Purple / indigo / violet / cyan / teal / pink accents (AI and premium hints, about 150 uses,
   `text-purple-400` is 3.2:1 on white): not a status, not the accent. Make them neutral
   (`text-foreground` / `text-muted-foreground`, `bg-muted`) or the single brand accent when
   they ARE the main action. Never add a fifth colour token for them.
4. Buttons: only the four variants; icon-only buttons keep an `aria-label`. Fields have visible labels.
5. Numbers use `tabular-nums`; headings and body use the two weights only.
6. Done when: the shared check passes on the tab in Arabic and English, desktop and 375px;
   the tab is reached by clicking from the locations list; no orange except the main action;
   tsc, eslint, jest pass; before/after screenshots attached and judged (the owner decides).
   Report what was verified in the browser and what only by tests. Then add a line to
   `docs/log/<date>.md` and update the tab's line in `docs/status.md`.

## Brief E (public pages, auth, onboarding; after the homepage, 2026-10-24)

Decision: `docs/decisions/2026-10-24-one-look-site-wide.md`. Glass is already on for every route.
Measured live at 1280px (dark blocks = surfaces darker than L 0.05, glows = blur >= 40px):

- E1 auth + onboarding: `/forgot-password`, `/reset-password` (12 low-contrast texts, 1 dark
  panel, 3 glows; `components/auth/auth-layout.tsx` has `bg-black` and an orange `blur-[100px]`
  blob, `sign-in-form.tsx` / `sign-up-form.tsx` divider labels sit on `bg-black`); `/login`,
  `/signup` share that layout; `/onboarding` uses `bg-black` and an orange glow in
  `onboarding-client.tsx`, `page.tsx`, `welcome-screen.tsx`.
- E2 free tools: `/tools`, `/tools/gbp-audit`, `/tools/review-generator`, `/tools/seo-checklist`
  (1-2 dark blocks and 1-2 glows each, set in each `page.tsx`; seo-checklist has 6 low-contrast
  texts and a dark modal).
- E3 content pages: `/pricing` (2 dark blocks, 2 low texts; `pro-plan-card.tsx`), `/compare`
  and `/compare/[slug]` (dark block, glow), `/status` (6 low texts), `/changelog` (315 low texts:
  its own greys from a dark terminal look; `app/changelog/**`, `components/changelog/**`).
  Already clean: `/about`, `/features`, `/blog`, `/alternatives/*`, `/privacy`, `/terms`.
  Rules: same as Brief C (Card for boxes, one orange per view, four Button variants, tokens only,
  no glows, no `bg-black` except true overlays at `bg-black/40` or lighter), one content frame
  `max-w-7xl px-6 lg:px-10` like the homepage, readable columns may stay narrower inside it.
  Done means the shared check reports `lowContrast` empty, 0 dark blocks, 0 glows on each page
  in Arabic at desktop and 375px, and the four gates pass.

## Brief F: dashboard tab merge (owner approved the profile-v2 prototype, 2026-10-24)

Decision: `docs/decisions/2026-10-24-dashboard-tabs-merge.md`. Prototype to make real:
`app/(dashboard)/dashboard/locations/[id]/profile-v2/` (page + `_components/`: audit side column,
section nav, collapsible section). Implemented by one `feature-implementer` agent; the reviewer
verifies live and commits.

1. `/profile` becomes the merged page: one server page loading profile, attributes and media data
   in parallel (`Promise.all`), the audit side column, the section nav, the collapsible previews
   (attributes 520px, photos 460px). Delete the `profile-v2` route.
2. Move the attributes and media UI into `profile/_components/attributes/` and
   `profile/_components/media/` (they now serve one page only); move the media loader in
   `media/page.tsx` into `app/data/` (AGENTS.md: loaders live in `app/data/`). Move
   `audit/_lib/finding-links.ts` and the severity pieces of `audit/_components/signal-row.tsx`
   that the side column uses into `lib/audit/` (`tests/unit/finding-links.test.ts` follows).
   Delete the audit report and every file the move leaves unused (search imports first).
   `lib/google/*` imports types from the attributes route folder: point them at the new place.
3. Old routes redirect: `/attributes` to `/profile#attributes`, `/media` to `/profile#photos`,
   `/audit` to `/profile`. Update every in-app link and `revalidatePath` that names the old
   routes (`getFindingActionHref` map, overview priorities and photo picker, `app/actions/*`,
   chat tool links, `app/data/audit.ts`, `lib/audit/*`) so nothing relies on the redirect.
4. Tab bar (`[id]/_components/tabs-navigation.tsx`): Overview, Reviews, Posts, Profile,
   Performance, AI assistant, then Settings as an icon-only gear at the end (with
   `aria-label`). Remove the Audit, Photos and Attributes tabs. Delete message keys left unused.
5. One header style for the three sections: `components/ui/section-header.tsx` (title,
   description, action on the side); remove the pages' own top headers from the moved
   attributes and media clients; keep the upload button as the photos section action.

## Brief G (2026-10-25): side columns and small fixes, three lanes in parallel

Decision: `docs/decisions/2026-10-24-dashboard-tabs-merge.md` (side columns with real information,
one content width). Reference pattern: the merged Profile tab
(`app/(dashboard)/dashboard/locations/[id]/profile/`: `page.tsx` grid
`lg:grid-cols-[minmax(0,1fr)_320px]`, sticky aside, `_components/audit-side-column.tsx`).
Implementers never commit; the reviewer verifies live and commits.

- G1 (agy, Gemini): Reviews tab side column. Folder `.../[id]/reviews/**` only. Sticky aside
  beside the inbox at lg: star distribution (5 to 1, counts and bars), reply rate, average reply
  time, the three most used reply templates. Computed from data the tab already loads or one
  read in `app/data/` with the existing ownership checks; no new tables, no new API routes.
- G2 (Sonnet): Posts tab side column. Folder `.../[id]/posts/**` only. Sticky aside beside the
  composer: a live preview of the post as Google shows it (updates while typing), the last three
  published posts with views and clicks if stored (otherwise date and type only, no invented
  numbers), and a reminder line when the last post is older than 7 days.
- G3 (Sonnet): small fixes. Homepage FAQ "contact the team" link 3.1:1 and `/about` footer links
  2.3:1 to 4.5:1; `components/ui/faq-list.tsx` boxes become `Card`; the locations list hides the
  search box and list/map toggle when there is exactly one location; every location tab's
  content sits in one `max-w-7xl` frame (check overview, reviews, posts, insights, settings,
  assistant stays full width).
  All: tokens only, four Button variants, one orange per view (decision 2026-10-24 one-orange
  calls), strings in `messages/en.json` and `ar.json`, files under 400 lines; gates `npx tsc
--noEmit -p .`, `npx eslint . --quiet`, `npx jest`, `bash scripts/check-design-tokens.sh`, and
  `bash scripts/ultimate-check.sh` (unused code, hygiene). Never edit `scripts/**` or `.husky/**`.
