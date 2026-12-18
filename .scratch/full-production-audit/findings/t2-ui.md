# T2 UI slice findings: components, hooks, i18n, messages, content, public

Status: complete for review (2026-12-18). Fixes need the owner's approval (plan.md "Permissions" 5).
Target: commit cfb4b8e6f740ed72d0e1475b0a79362e63cbddb3, worktree `friday/audit-components-hooks-i18n-and-ui-98ef`, clean.
Mode: read-only local source review. Nothing was run in a browser; no app code was edited.
IDs: `T2-` prefix. Severity: critical, high, medium, low, info.

## Summary (ranked)

Totals: 0 critical · 11 high · 39 medium · 35 low · 12 info (97 IDs, T2-001..T2-097; several group repeated issues).

| ID          | Sev             | Area          | One line                                                                                                                                                                   |
| ----------- | --------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T2-054      | high            | security      | Open redirect after sign-in: `/login?redirect=/.//evil.com` (root cause in `lib/auth/redirect-utils.ts`, same as T3-46); only user-controlled navigation sink in the slice |
| T2-074      | high            | claims        | `public/maintenance.html` is live with a fake testimonial, invented stats and a signup form posting to a non-existent API                                                  |
| T2-084      | high            | claims        | Onboarding prints fake ✓ steps on a timer, incl. "19 FAQ entries created" for everyone                                                                                     |
| T2-085      | high            | claims        | "Most Popular" badge on pricing (banned by decision)                                                                                                                       |
| T2-086      | high            | claims        | /features sells role-based access, post scheduling and bulk hours with no "Coming soon"                                                                                    |
| T2-087      | high            | claims        | "Free Trial" copy; no trial exists (permanent Free plan)                                                                                                                   |
| T2-075      | high            | content       | Blog: "30+ templates" (15 exist), invented causation, misquoted Google ranking confirmation                                                                                |
| T2-076      | high            | content       | ~25 unsourced statistics in blog posts, one internal contradiction (50-60% vs 32%)                                                                                         |
| T2-082      | high            | SEO (T1 file) | `app/robots.ts` disallows `/_next/`: Google cannot fetch CSS/JS to render pages                                                                                            |
| T2-001      | high            | messages      | `agent.prompt_draft_review_reply` never existed: assistant "draft reply" sends a raw key to the AI                                                                         |
| T2-002      | high            | layout        | Notification rows never show the venue name (relation read as an array)                                                                                                    |
| T2-055      | medium          | RTL/blog      | Arabic blog TOC and heading anchors broken (slugify strips Arabic)                                                                                                         |
| T2-056      | medium          | auth          | Sign-in client allows 6 chars, server requires 8: 6–7 char passwords can never sign in                                                                                     |
| T2-038      | medium          | claims        | "Nothing is posted until you approve" is false with Pro auto-reply                                                                                                         |
| T2-003      | medium          | a11y/RTL      | No Radix `DirectionProvider`: tabs, sliders, radios run LTR in Arabic                                                                                                      |
| T2-004/005  | medium          | RTL/a11y      | Switch thumb leaves its track in RTL; Progress never passes `value`                                                                                                        |
| T2-062/063  | medium          | chat          | WhatsApp fallback to a placeholder number with chat history; unguarded localStorage in render can blank public pages                                                       |
| T2-034..037 | medium          | marketing     | Dead "How it works" anchor; inaccessible mobile menu; phone scene exposed to screen readers; animation never pauses                                                        |
| T2-088..093 | medium          | copy          | Month-to-month FAQ vs yearly billing; overclaims; missing Arabic plurals; `{detail}` mismatch; "location" as map location; garbled privacy Arabic                          |
| others      | medium/low/info | —             | Sections below, grouped by part                                                                                                                                            |

---

## High

### T2-001 · high · missing message key sent to the AI as a prompt

- File: `app/(dashboard)/dashboard/locations/[id]/assistant/assistant-client.tsx:215` (caller, T1's slice); `messages/en.json` + `messages/ar.json` namespace `agent` (missing key, this slice).
- Evidence: `const prompt = tAgent("prompt_draft_review_reply", { reviewId, reviewerName, rating, commentContext });` then `handleSuggestedPrompt(prompt)`. `agent.prompt_draft_review_reply` is absent from both files; `git log -S'"prompt_draft_review_reply"' -- messages/en.json` returns no commit, so it never existed. Sibling keys `agent.review_comment_text` and `agent.review_no_comment_text` do exist.
- Impact: when an owner clicks the "draft a reply" action on a review in the assistant, next-intl returns the key path (`agent.prompt_draft_review_reply`) and logs an error; that string is sent to the AI as the user's message. The core "reply to this review" journey from the assistant produces a nonsense prompt with no review details.
- Fix: add `agent.prompt_draft_review_reply` to both files, e.g. en: `Draft a reply to the review from {reviewerName} ({rating} stars, review ID {reviewId}). {commentContext}` and the formal-MSA ar equivalent; add a unit test that every `t("…")` literal key in `app/` and `components/` exists in `messages/en.json` (the repo-wide script used here: `/tmp/t2-usage.js`, logic described under "Method").
- Verification: code and git history read; not clicked live.

### T2-002 · high · notification rows never show the venue name

- File: `components/layout/notifications-dropdown.tsx:56,72,76` (display at 151-155).
- Evidence: query `location:locations(location_name)`; cast `location: { location_name: string }[] | null`; read `r.location?.[0]?.location_name`.
- Root cause: `reviews.location_id` → `locations.id` is many-to-one (`lib/db/schema.ts:553-555`); PostgREST returns an object, not an array, so `[0]` is always `undefined`. The inline cast hides it from the type checker.
- Impact: owners with several venues cannot tell which venue a review notification belongs to.
- Fix: type as `{ location_name: string } | null` and read `r.location?.location_name ?? ""`; better, move the query to a typed loader in `app/data/` (AGENTS.md §7 server-first).

---

## Medium

### T2-003 · medium · no Radix DirectionProvider

- Files: `app/providers.tsx` (root); affects `components/ui/tabs.tsx`, `slider.tsx`, `radio-group.tsx`, `scroll-area.tsx`, `dropdown-menu.tsx`, `select.tsx`, `accordion.tsx`.
- Evidence: `grep -rn DirectionProvider app components lib` returns nothing; only `<html dir>` is set (`app/layout.tsx:129`). Radix `useDirection()` reads context only and defaults to `ltr`.
- Impact (Arabic): location tab bar arrow keys reversed; sliders fill from the left and keys reversed; radio arrow keys reversed; scrollbar on the wrong side.
- Fix: wrap children in `<DirectionProvider dir={isRTL ? "rtl" : "ltr"}>` from `@radix-ui/react-direction` in `app/providers.tsx`.

### T2-004 · medium · Switch thumb leaves the track in RTL

- File: `components/ui/switch.tsx:22`.
- Evidence: `data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0`.
- Impact: in Arabic the unchecked thumb starts at the right and "checked" pushes it outside the track; on/off reads wrong. Used in ~9 dashboard files (notifications, hours, auto-reply, brand DNA).
- Fix: add `rtl:data-[state=checked]:-translate-x-4`.

### T2-005 · medium · Progress never passes value

- File: `components/ui/progress.tsx:17-34`.
- Evidence: `({ className, value, indicatorClassName, ...props })` then `<ProgressPrimitive.Root … {...props}>` (no `value`); indicator `translateX(-${100 - (value ?? 0)}%)`.
- Impact: Radix renders `role="progressbar"` with no `aria-valuenow` and `data-state="indeterminate"` for all 13 callers (onboarding sync, SEO checklist, owner health cards); and the fill runs left-to-right in Arabic.
- Fix: pass `value={value}` to Root; use `style={{ width: \`${value ?? 0}%\` }}`(or`rtl:-scale-x-100` on Root).

### T2-006 · medium · language toggle unreachable by keyboard in the user menu

- Files: `components/layout/header.tsx:217`; `components/ui/language-switcher.tsx:204-222`.
- Evidence: `<LanguageSwitcherMenuItem />` inside `<DropdownMenuContent>` renders a plain `<Button>`, not `DropdownMenuItem`.
- Impact: Radix menus move focus only across `role="menuitem"`; keyboard and screen-reader users cannot switch language from the dashboard; ARIA ownership error; click leaves the menu open.
- Fix: render as `<DropdownMenuItem onSelect={handleToggle}>`.

### T2-007 · medium · icon-only header buttons without accessible names

- `components/layout/header.tsx:159-166` mobile search button; `components/layout/notifications-dropdown.tsx:96-107` bell (name is just the unread count, or nothing); `components/layout/search-command.tsx:113-121` clear-query X; `components/layout/header.tsx:177-190` avatar trigger (name from `alt={user.name ?? "User"}`, hardcoded English).
- Impact: screen readers announce "button" or a bare number in the dashboard header on every page.
- Fix: `aria-label={t(...)}` with new `header.*` keys in both message files; `AvatarImage alt=""`.

### T2-008 · medium · dialog headers hard-left in Arabic

- Files: `components/ui/dialog.tsx:73`, `components/ui/alert-dialog.tsx:82`, `components/ui/sheet.tsx:92`.
- Evidence: `"flex flex-col gap-2 text-center sm:text-left"`.
- Impact: every dialog/sheet title and description is left-aligned on ≥ sm screens in Arabic.
- Fix: `sm:text-start` in all three.

### T2-009 · medium · location search input unlabeled, no focus cue

- Files: `components/layout/search-command.tsx:103-111`; `components/ui/input.tsx:20-21` (`bare` sets `focus-visible:ring-0`).
- Fix: `aria-label={t("search_locations")}`; `focus-within:` ring on the wrapper at line 101.

---

## Low

### T2-010 · low · JsonLd does not escape `<`

- File: `components/seo/json-ld.tsx:11` — `dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}`.
- Callers (19, all first-party data: messages, MDX frontmatter, constants): `app/layout.tsx:152`, `app/page.tsx:81-82`, `app/tools/**`, `app/faq/page.tsx:58`, `app/blog/[slug]/page.tsx:191-192`, `app/compare/**`, `app/alternatives/[tool]/page.tsx:130-131`, `app/pricing/page.tsx:106-107`.
- Impact: not exploitable today; any future DB/GBP-fed value or a blog title containing `</script>` would break out into HTML on public pages. `lib/assistant/reports/local-business-schema.ts:229` already escapes, so the two are inconsistent.
- Fix: `JSON.stringify(data).replace(/</g, "\\u003c")` plus a unit test with `"</script><img onerror=…>"`.

### T2-011 · low · 336 unused message keys

- Files: `messages/en.json`, `messages/ar.json`. Full list: method below; by namespace: `locations` 253, `overview_page` 36, `reviews_page` 10, `review_link` 10, `billing` 8, `settings_notifications` 4, `overview_reasons` 3, `error` 3, `common` 2, `auth` 2, `seo` 1, `header` 1, `commandCenter` 1, `aiInsights` 1, `removedLocations` 1.
- Evidence examples: `review_link.panel_title`, `overview_page.welcome_greeting`, `billing.upgrade_for_ai_title`, `settings_notifications.urgent_reviews_label`, `header.toggle_sidebar`, `error.tsx.application_error`, and machine-generated names such as `locations.0_up_performancedata_performancedataactionstrend` and `locations.write_250750_chars_with`. None of their last segments appears as a word anywhere in `app/ components/ lib/ hooks/ i18n/`.
- Impact: ~8 KB of dead English and more Arabic per page; `app/layout.tsx:112,159` passes the whole `getMessages()` (en 236 KB, ar 354 KB raw, ar ~79 KB gzip) to `NextIntlClientProvider` on every page, so dead keys are shipped to every client. Translators maintain strings nobody sees; violates "nothing unused" (`2026-10-23-component-organization.md`).
- Fix: delete the listed keys from both files after a final grep per key (dynamic `t(\`x.${y}\`)` prefixes were already excluded); separately (T1/perf) pass only the namespaces each client tree needs.
- Confidence: heuristic static analysis; each key should be grepped once more before deletion.

### T2-012 · low · hardcoded English strings in ui/layout

- `components/ui/dialog.tsx:138,143` fallback `Dialog` / `Dialog description` (announced in English for search-command, reviews-dialogs and media-uploader dialogs); `components/layout/notifications-dropdown.tsx:149` `"Anonymous"`, `:160` always appends `...`; `components/layout/header.tsx:184` `"User"`; `header.tsx:154` and `search-command.tsx:164-168` `⌘K` shown on Windows and split across three strings (breaks Arabic word order).
- Fix: message keys; one ICU message with a rich `<kbd>` tag; `aria-describedby={undefined}` instead of fake descriptions.

### T2-013 · low · dialog title auto-detection is shallow

- `components/ui/dialog.tsx:89-123`: checks direct children and one level inside `DialogHeader` only; a nested `DialogTitle` triggers a second hidden "Dialog" title with the same Radix id. Latent (no current caller found nesting deeper). Fix: drop auto-detection; require callers to render a title.

### T2-014 · low · physical direction classes in components/ui

- `select.tsx:102,107` (`pr-8 pl-2`, `right-2`) → `pe-8 ps-2`, `end-2`; `language-switcher.tsx:216` `text-left` → `text-start`; `star-rating.tsx:43` `ml-1` → `ms-1`; `dropdown-menu.tsx:40,58` `pl-8` (prop `inset` has no caller: delete); `scroll-area.tsx:35` `border-l` → `border-s`; `sheet.tsx:40-42` physical sides (template-manager-dialog uses default `right`); `section-header.tsx:47` `ArrowRight` not mirrored → `rtl:-scale-x-100`.

### T2-015 · low · raw overlay colours, three strengths

- `components/ui/dialog.tsx:45` `bg-black/70`, `alert-dialog.tsx:46` `bg-black/50`, `sheet.tsx:23` `bg-black/80`. `scripts/check-design-tokens.sh` covers `white` but not `black`. Fix: one `--overlay` token; add `black` to the check.

### T2-016 · low · location search race and "No results" flash

- `components/layout/search-command.tsx:39-91`: cleanup only clears the timeout; a slow response for an older query overwrites newer results and clears `isSearching` early; "No results" flashes during the 300 ms debounce; `auth.getUser()` round-trip per search; `%`/`_` act as `ilike` wildcards. Fix: cancelled flag or abort signal, set loading on change, drop `getUser()`, escape wildcards.

### T2-017 · low · notification badge is not "unread" and never clears

- `components/layout/notifications-dropdown.tsx:47-83`: counts rows inserted in the last 7 days (sync time), fetched once, no read state, every item links to `/dashboard/locations`; client-side Supabase query against the server-first rule. Fix: data loader, honest label or read marker, link to the venue's reviews.

### T2-018 · low · footer status always "operational"

- `components/layout/system-status.tsx:19-31` calls `/api/health` without `?detailed=true` (`app/api/health/route.ts:12-17` then always returns `ok`); polls every 60 s even in background tabs. Fix: honest label or cached detailed status; pause while `document.hidden`.

### T2-019 · low · language switcher name and locale source

- `components/ui/language-switcher.tsx:92-121,172-174`: compact trigger's accessible name is "en"/"ar"; dashboard current locale read from `getBestLocale()` (cookie or `navigator.language`) instead of `useLocale()`; menu-item variant duplicates the switching logic (62-85 vs 182-202). Fix: `useLocale()`, one `useSwitchLocale()` hook, aria-label key.

### T2-020 · low · ⌘K fails on Arabic keyboard layout

- `components/layout/header.tsx:61` `e.key === "k"` (Arabic layout gives "ن", Caps Lock "K"). Fix: `e.code === "KeyK"`.

### T2-021 · low · StarRating has no text alternative

- `components/ui/star-rating.tsx:25-47`: icons `aria-hidden`, default `showValue=false` gives screen readers nothing; `i < rating` rounds 4.1 up to 5 (latent, callers pass integers). Fix: `role="img" aria-label` + `Math.round`.

### T2-022 · low · mobile nav lacks aria-current; owner email in client bundle

- `components/layout/mobile-sidebar-content.tsx:64-79,8,55`: active state is colour only; `OWNER_EMAILS` imported client-side (UI-only gating; server-side gate of `/dashboard/owner` is T1's to verify).

### T2-023 · low · LocationSelectorWrapper fixed width and id

- `components/ui/location-selector-wrapper.tsx:49,57-58`: `w-[400px]`/`w-[350px]` overflows phones < 390 px; other widths silently ignored; fixed `id="location-select"`. Fix: `w-full sm:w-[350px]`, `useId()`.

### T2-024 · low · Button loading state not announced

- `components/ui/button.tsx:82-89`. Fix: `aria-busy`, `aria-hidden` on the spinner.

### T2-025 · low · Tooltip not portalled

- `components/ui/tooltip.tsx:18-26`: renders in place; inside `backdrop-blur` ancestors (header) fixed positioning can clip. Needs per-caller check. Fix: `TooltipPrimitive.Portal`.

---

## Info

- T2-026 · duplicate building blocks: `components/locations/empty-state.tsx` vs `components/ui/empty-state.tsx`; `components/marketing/blueprint/section-header.tsx` vs `components/ui/section-header.tsx`; `app/tools/review-generator/_components/star-rating.tsx` vs `components/ui/star-rating.tsx`; hand-built list in `search-command.tsx` while `components/ui/command.tsx` (cmdk) exists.
- T2-027 · Badge `destructive` is filled red, Button `destructive` is outline-only (per 2026-10-24): confirm with the owner.
- T2-028 · `components/ui/accordion.tsx:48`: `className` goes to the inner div, not the animated Content.
- T2-029 · `components/seo/google-tag-manager.tsx`: `gtmId` validated by `/^GTM-[A-Z0-9]+$/` before interpolation (safe); no Consent Mode default (compliance question).
- T2-030 · `components/theme-provider.tsx`: hydration-safe; `defaultTheme="dark" enableSystem` in Providers is dead config since layout forces light.
- T2-031 · `components.json` targets shadcn "new-york": `shadcn add` will reintroduce `bg-black/*`, `sm:text-left` and physical classes; run the token check and an RTL grep after each add.
- T2-032 · `components/layout/header.tsx:51-56` `handleSignOut` has no error handling.
- T2-033 · hero phone scene (`components/marketing/hero-v2/phone-scene/**`) is intentionally excluded from the token check (`scripts/check-design-tokens.sh:8`); its ~150 raw colours mimic Google's UI. Accepted, recorded for completeness.

---

## Method and verified-clean checks

- en/ar key parity (node script over flattened JSON): 3,991 keys each, 0 only-en, 0 only-ar, 0 type mismatches, 0 empty values, 0 duplicate keys (python `object_pairs_hook`).
- Used-vs-defined keys: per file, each `const x = useTranslations|getTranslations("ns")` binding is followed to `x("key")`, `x.rich/raw/has("key")` and ternary literals; template-literal keys are recorded as dynamic prefixes and excluded from "unused". 960 files scanned (`app components lib hooks i18n`), 2,013 static keys used, 66 dynamic prefixes. 19 "missing" hits: 18 false positives (two `t` bindings in `app/faq/page.tsx`; array index access `onboarding.terminal_waiting_messages.N`, which next-intl resolves), 1 real (T2-001).
- XSS sinks in slice: `dangerouslySetInnerHTML` only in `components/seo/json-ld.tsx`; `innerHTML` only in `public/maintenance.html` (pending part D review). No `eval`, `new Function` or `javascript:` in components/hooks/i18n/content.
- `console.*`: 0 in components, hooks, i18n. `any`/`as any`: 0.
- `bash scripts/check-design-tokens.sh`: "UI code uses tokens and the shared building blocks only" (passes; see T2-015 and T2-033 for what it does not cover).

---

## Part C — components/marketing (40 files, 3,268 lines, read in full)

Verified by me after the reader: T2-034 (no `id="how-it-works"` anywhere in `app/` or `components/`), T2-038 (`lib/inngest/functions/handle-new-review.ts:181-187,398-402` posts non-negative replies without approval when the plan allows auto-reply; `messages/en.json:3667` says "Nothing is posted until you approve."). The others are verified from code by the reader.

### T2-034 · medium · "How it works" nav link goes nowhere

- `components/marketing/site-header.tsx:27` and `site-footer.tsx:20` link `/#how-it-works`; `components/marketing/home/how-it-works.tsx:10` renders `<SectionFrame index="03" grid …>` with no id.
- Impact: a main nav item on every public page lands at the homepage top.
- Fix: `<SectionFrame id="how-it-works" …>` plus `scroll-mt-16` for the fixed header.

### T2-035 · medium · mobile menu is not an accessible disclosure/dialog

- `site-header.tsx:156-168` toggle has `aria-label` only (no `aria-expanded`/`aria-controls`); `:173-253` full-screen overlay without `role="dialog"`, Escape, focus move/trap/return; page behind stays tabbable; links outside the `<nav>` landmark.
- Fix: use `components/ui/sheet.tsx` (Radix gives trap and return), or add `aria-expanded`, `aria-controls`, Escape handler, focus management and `<nav aria-label>`.

### T2-036 · medium · animated phone scene exposed to screen readers

- `hero-v2/phone-scene.tsx:35` no `aria-hidden`; invented-venue headings `<h3>` (`:99`), `<h4>` (`reviews-block.tsx:32`, `updates-section.tsx:30`), `<h5>` (`updates-section.tsx:50,76`) sit between the homepage `<h1>` and first `<h2>`; fake buttons `drafting-panel.tsx:88-94`, `updates-section.tsx:57-63`.
- Fix: `aria-hidden="true"` on the scene wrapper, keep the visible caption (`:190`) as the text alternative; fake buttons → `<span>`.

### T2-037 · medium · hero animation never pauses; Tailwind animations ignore reduced motion

- `phone-scene/use-venue-cycle.ts:44-167` loops forever (37 timeouts per loop, ~30 re-renders), off-screen and in hidden tabs; no pause control (WCAG 2.2.2). Unmount cleanup and closures are correct.
- `animate-ping` (`drafting-panel.tsx:54`), `animate-pulse` (`drafting-panel.tsx:69`, `site-footer.tsx:184`, `venue-check.tsx:200-218`), `animate-spin` (`venue-check.tsx:291`) are not in the reduced-motion block `styles/animations.css:115-125`; no `MotionConfig reducedMotion="user"`.
- Fix: gate the loop on IntersectionObserver + `visibilitychange`; pause control or stop after N loops; `motion-safe:` prefixes; `<MotionConfig reducedMotion="user">` in providers.

### T2-038 · medium · "Nothing is posted until you approve" is false with auto-reply

- `home/hero.tsx:26` (`home_v3.hero.muted`, `messages/en.json:3667`), `home/how-it-works.tsx:28` (`check_1`), while `home/pricing-strip.tsx:24` sells Pro auto-reply and `lib/inngest/functions/handle-new-review.ts:398-402` posts non-negative replies without approval when allowed.
- Impact: breaks `2026-10-22-no-fabricated-claims.md` (every claim true and checkable).
- Fix (owner wording): "Nothing is posted until you approve, unless you turn on auto-reply", en + ar.

### T2-039 · medium · footer always says "All systems operational"

- `site-footer.tsx:181-191` green pulse + `footer_all_systems_operational` unconditionally; `app/status/status-content.tsx:19-25,78` has real states. Same family as T2-018.
- Fix: neutral "System status" text or the real state.

### T2-040 · medium · header and footer invisible until hydration; footer needlessly client

- `site-header.tsx:87-90` `motion.nav initial={{ opacity: 0 }}`; `site-footer.tsx:44-48` likewise; SSR HTML ships them at opacity 0. `site-footer.tsx:1` is `"use client"` only for this.
- Fix: drop the entrance animations (or CSS `motion-safe`), make the footer a server component.

### T2-041 · medium · header calls Supabase `getUser()` on every public page view

- `site-header.tsx:30-48`: auth network round trip per mount + supabase-js on all marketing pages; logged-in users see "Login / Start free" flash.
- Fix: `getSession()` (local) for UI, or auth state from the server layout.

### T2-042 · medium · venue check: stuck spinner, no abort/timeout, wrong error text

- `hero-v2/venue-check.tsx:50-90`: query dropping below 2 chars mid-fetch skips `setIsSearching(false)` → spinner stuck; stale autocomplete requests keep running against the paid Places API; `handleSelect` (`:116`) has no timeout; every non-OK status (429, 404, 500) shows `error_reach_google`.
- Fix: reset loading in early return/cleanup; `AbortController`; `AbortSignal.timeout(15000)`; a 429 message key.

### T2-043 · medium · venue check combobox: no name, no announcements, focus lost

- `venue-check.tsx:265-286` `role="combobox"` with placeholder only; no live region for loading/results/no-results (`landing_v2.check.no_results` exists but unused); error card `:335-343` lacks `role="alert"`; focus falls to `<body>` when the result replaces the input.
- Fix: `aria-label`, `role="status"` sr-only line using `no_results`, `role="alert"`, focus the result heading.

### T2-044 · low · venue-check result details

- External data renders as escaped React text; only internal URL `/signup?place=${encodeURIComponent(placeId)}` (`venue-check-result.tsx:323`) — no XSS, `sanitizeUrl` not needed (verified clean). Minor: `#{rank} / {total}` (`:188-191`) and `★` (`:250`) outside i18n; heading order on `/tools/gbp-audit` skips h2.

### T2-045 · low · loading shimmer never visible

- `venue-check.tsx:196` `-translate-x-full animate-[shimmer_2s_infinite]` but keyframe animates `background-position` (`styles/animations.css:68-75`). Fix: delete or use `.shimmer`.

### T2-046 · low · `origin-start` is not a Tailwind 4 class

- `phone-scene.tsx:152`. Underline grows from centre. Fix: `ltr:origin-left rtl:origin-right`.

### T2-047 · low · RTL items in marketing

- `phone-scene/hours-chip.tsx:23-25` `x: 20` physical (wrong direction in Arabic); `home/pricing-strip.tsx:62` renders `+$12شهريًا` with no space (en "/month" vs ar "شهريًا") → one ICU key per locale; `site-header.tsx:194` `left-0 right-0` → `inset-x-0` (cosmetic). Correct and verified: `profile-header.tsx:60,83`, `cta-circle.tsx:31`, `flow-diagram.tsx:31`, `venue-check-result.tsx:326`, `section-frame.tsx:9-14`, `hairline-columns.tsx`, `step-strip.tsx`.

### T2-048 · low · mobile drafting panel may cover the caption (needs visual check)

- `drafting-panel.tsx:40` `absolute top-[636px]` inside `scale-[0.82]` box of `h-[640px]` (`phone-scene.tsx:35-37`); computed overlap ~587–685 px with the caption; permanent with reduced motion. Verify at 375 px en/ar.

### T2-049 · low · token use outside the Google drawing

- `site-header.tsx:184` `bg-black/80`; NNH's own orange hard-coded `#FF6B00` in the excluded folder (`drafting-panel.tsx:54,55,69`, `event-post-card.tsx:43`, `hours-chip.tsx:39`, `notification-overlay.tsx:33`, `phone-scene.tsx:152`) — the exclusion covers Google's colours, not NNH's brand; `site-footer.tsx:42,177` `border-ui-2` is white on the light page (near-invisible). Fix: overlay token, `primary`, `border-border`.

### T2-050 · low · pricing feature lists duplicated; JSON-LD prices hard-coded

- Prices verified: `pricing-strip.tsx:61-62` reads `PRO_PRICING` (`lib/config/subscription-plans.ts:76-81`) → $19 / +$12. But `app/page.tsx` JSON-LD hard-codes `"19"` and "$12"; strip and `/pricing` lists differ despite the `:45` comment; `COMING_SOON` (`:39-43`) duplicates flags in `app/pricing/_components/pricing-content/pro-plan-card.tsx:59` and `app/pricing/pricing-content.tsx:134-140`. Fix: one shared feature list with `comingSoon` flags.
- Owner question: Pro "Priority Support" and Agency "Dedicated Account Manager" are shown as available — are they real services today? `maxTeamMembers` is config-only (correctly "Coming soon").

### T2-051 · low · timing/ranking claims to confirm (needs verification)

- `landing_v2.check.subtext` "10 seconds", `owner_only_note` "two minutes", `home_v3.diagram.check_3`/`steps.before`/`cta.accent` "ready in two minutes", `diff_fresh_old` "Fresh reviews help you show up higher on Google" (close to a ranking claim).

### T2-052 · low · small markup and a11y items

- Logo `alt="NNH AI Studio"` next to the same visible text (`site-header.tsx:100-109`, `site-footer.tsx:54-63`) → `alt=""`; footer column titles `<h4>` without parents (`site-footer.tsx:103,122,141,160`); `motion.nav` without `aria-label`; scroll listener not passive (`site-header.tsx:54`); stale comment `:60`; new-tab links without hint (`social-button.tsx:34`); `new Date().getFullYear()` in a client component (`site-footer.tsx:14`).

### T2-053 · info · marketing boundaries, examples, unused

- Unneeded `"use client"` in `phone-frame.tsx`, `photo-strip.tsx`, `profile-header.tsx`, `action-buttons-row.tsx`, `venue-check-result.tsx` (client anyway via parent). PhoneScene (~1,000 lines, framer) is above-the-fold client code; not measured.
- Invented example venues ("Marina Grill House", "Corner Roast Café", "Lina Beauty Lounge", "Level 9 Dubai"; ratings in `phone-scene/venues.ts:3-6`) are labelled by the visible caption "Example of what your customers see on Google"; not checked online against real Dubai venues.
- No unused files or exports in marketing; only `landing_v2.check.no_results` unused (see T2-043).

---

## Part B — auth, blog, changelog, chat-widget, locations, hooks, i18n/request.ts (42 files, 4,925 lines, read in full)

Verified by me after the reader: T2-054 (node: `new URL("/.//evil.com","https://nnh.local")` → pathname `//evil.com`; same for `/..//`, `/a/..//`, `/%2e//`), T2-055 (`lib/blog.ts` + `mdx-components.tsx:14-19` `replace(/[^a-z0-9]+/g,"-")`), T2-056 (`sign-in-form.tsx:26` `min(6)` vs `app/actions/auth.ts:49` `min(8)`).

### T2-054 · high · open redirect after sign-in (same root cause as T3-46)

- Files: `components/auth/login-form.tsx:25-29` reads `searchParams.get("redirect")` → `components/auth/login-form/sign-in-form.tsx:61-63` `router.push(postLoginPath)`; root cause `lib/auth/redirect-utils.ts:16-26` (T3's file).
- Evidence: the `startsWith("//")` check runs before WHATWG normalisation; `/.//evil.com`, `/..//evil.com`, `/a/..//evil.com`, `/%2e//evil.com` all return `//evil.com`. Next 16 `router.push` to a different origin does a full `location.assign` (reader confirmed in `app-router.js:254-261`, not live).
- Impact: `https://nnh.ae/login?redirect=/.//evil.com` sends the user to an attacker page right after a real sign-in (phishing). The OAuth route (`app/auth/supabase/route.ts:12`) prefixes the base URL, so `https://nnh.ae//evil.com` stays same-host there.
- Fix (one place, `lib/auth/redirect-utils.ts`): compute `out = url.pathname + url.search + url.hash`; return fallback if `url.origin !== INTERNAL_REDIRECT_BASE || out.startsWith("//") || out.startsWith("/\\")`. Unit tests for the four payloads.
- Sweep of all navigation sinks in components/ and hooks/ (Captain's lead): `router.push/replace`, `location.assign/replace`, `window.open`, `redirect(`. Only `sign-in-form.tsx:62` takes a user-supplied path. `components/ui/language-switcher.tsx:77,195` builds its target from the current pathname via `localizePath`; a `//…` path never matches `isLocalizedPublicPath`, so it is returned unchanged (with its `/en` prefix) — not exploitable. `reset-password-form.tsx:119`, `header.tsx:54`, `use-ai-access.ts:97,105` use constants; `use-widget-chat.ts:254` opens a `wa.me` URL (see T2-062).

### T2-055 · medium · Arabic blog table of contents and anchors broken

- Files: `components/blog/mdx-components.tsx:14-19,31-47`; `lib/blog.ts:125-163` `extractHeadings`; rendered `components/blog/blog-post.tsx:165-173`.
- Evidence: slugify keeps only `[a-z0-9]`. Node run on the 4 Arabic posts: ids `"google"` ×5 and `""` ×3 (google-business-profile-guide), `"google"` ×4 / `""` ×2 (google-posts-offers-events), `""` ×5 (ramadan-hours-google), `""` ×3 (reply-to-google-reviews). `h2` only takes an id when children is a string.
- Impact: every Arabic TOC link jumps to the wrong place or the top; duplicate DOM ids and duplicate React keys.
- Fix: one Unicode-aware slugger in `lib/blog.ts` (`/[^\p{L}\p{N}]+/gu`, de-duplicated with a counter, or `github-slugger`), used by both the renderer and `extractHeadings`.

### T2-056 · medium · sign-in rejects 6–7 character passwords on the server

- `components/auth/login-form/sign-in-form.tsx:26` `min(6)` vs `app/actions/auth.ts:49` `min(8)`; the form does not render `fieldErrors`, so the user sees only "Invalid input".
- Impact: any account with a 6–7 char password (Supabase default minimum is 6) cannot sign in, with no explanation. Whether such accounts exist needs a read-only Supabase check.
- Fix: login schemas use `min(1)` on both sides; strength rules belong to sign-up and reset only.

### T2-057 · medium · password rules differ between client and server for sign-up and reset

- Client `sign-up-form.tsx:43-47`, `reset-password-form.tsx:34-38`, checklist `auth-components.tsx:67-83` (8 chars, upper, digit); server `app/actions/auth.ts:134-140,171-177` also requires lowercase. `PASSWORD1` shows "Strong" then fails with an English server message.
- Fix: one shared `passwordSchema` in `lib/auth/`, imported by both forms and both actions; add the lowercase rule to the checklist.

### T2-058 · medium · auth forms: unlabeled show/hide buttons, errors not linked or announced, no autocomplete

- Show/hide buttons without `aria-label`/`aria-pressed`: `sign-in-form.tsx:200-212`, `sign-up-form.tsx:251-263,287-299`, `reset-password-form.tsx:268-282,306-318`.
- No `aria-invalid`/`aria-describedby` on inputs; error `<p>`s and banners lack `role="alert"`: `sign-in-form.tsx:115-125,177-179,214-216`, `sign-up-form.tsx:146-156,208-210,230-232,301-305`, `forgot-password-form.tsx:142-152,176-178`, `reset-password-form.tsx:235-245,320-324`, `auth-components.tsx:261-276`.
- No `autoComplete` on any auth input (password managers degrade).
- Fix: as listed; new `auth.show_password`/`hide_password` keys in both files.

### T2-059 · medium · chat widget is silent to screen readers and drops focus

- `chat-window.tsx:21-31` no `role="dialog"`/label, no focus move, no Esc, no focus return; `chat-bubble.tsx:14-24` no `aria-expanded`; `chat-messages.tsx:29` not `role="log" aria-live="polite"`; `typing-indicator.tsx:16` no `role="status"`; `chat-input.tsx:64-80` placeholder only and `disabled={isLoading}` drops focus after every send; `handoff-prompt.tsx:64-66` unlabeled close, `:99-133` placeholder-only inputs, `:135-137` error without `role="alert"`.
- Fix: as listed; keep the textarea enabled and block sending instead of disabling it.

### T2-060 · medium · chat errors are never shown

- `hooks/use-widget-chat.ts:126,162-176` sets `error`; `chat-window.tsx` never reads it. On 429/500/network failure the typing dots vanish and the message stays unanswered.
- Fix: render `chat.error` as a translated `role="alert"` line with a retry button.

### T2-061 · medium · chat transport frozen at first render; contact panel reopens itself

- `hooks/use-widget-chat.ts:137-151`: `@ai-sdk/react@3.0.107` keeps the first transport (`dist/index.mjs:185`), so `pageUrl` stays the landing path after client navigation and `locale` can go stale. Fix: `prepareSendMessagesRequest` reading values at send time, or `id: \`${sessionId}-${locale}\``.
- `:234-256,309-347`: the trigger effect depends on `[messages, showContactOptions, isHandoffOpen]`, so after `openWhatsApp()`/`closeHandoff()` it re-fires on the same last message; `closeContactOptions` is never used and `contact-options.tsx` has no close button; triggers are common phrases ("our team", "contact us"). Fix: remember the last triggering message id; add a close button; server-sent handoff flag.

### T2-062 · medium · WhatsApp handoff falls back to a placeholder number with chat history

- `hooks/use-widget-chat.ts:235-254`: `envPhone … : "971501234567"`; prefills the last 5 messages (English text even in Arabic) and `window.open(url, "_blank")` without `noopener`.
- Impact: if `NEXT_PUBLIC_WHATSAPP_NUMBER` is missing from a build, a visitor's conversation is prefilled to a number that may belong to a stranger. Whether it is set in Railway needs verification (env not read).
- Fix: no fallback; hide the button when unset; prefill text from `chatWidget` messages; `"noopener,noreferrer"`.

### T2-063 · medium · chat reads localStorage during render, unguarded

- `hooks/use-widget-chat.ts:61-78,120-123`: `localStorage.getItem/setItem` in a `useState` initialiser; throws `SecurityError` when storage is blocked; `ChatWidget` sits in `app/layout.tsx`, so the throw can blank public pages. Writes an identifier for every visitor on load (consent). Session id uses `Math.random`, and it is the only guard on `getConversationSummaryAction` (`app/actions/public-chat.ts:158-207`, T1 to confirm).
- Fix: try/catch with in-memory fallback, create the id lazily on first send, `crypto.randomUUID()`.

### T2-064 · medium · `useServerAction` treats void success as error; English toasts

- `hooks/use-server-action.ts:189,200-201,212,236`: `if (result.success && result.data !== undefined)` else error toast; strings "Action completed successfully!", "An unexpected error occurred." hardcoded. Which actions return void needs a caller check.
- Fix: branch on `result.success`; `useTranslations("common")` keys. Also add an in-flight guard (`:178-258` runs twice on double submit; first `finally` clears `isPending` early).

### T2-065 · medium · `useThrottledAction` leaves superseded promises pending forever

- `hooks/use-throttled-action.ts:89-96,109-131`: `clearTimeout` drops the scheduled call but never settles its Promise (also on unmount); default `{leading:false}` still runs the first call immediately (`:139`, contradicts the doc); both-false warning fires every render and changes nothing.
- Fix: keep the pending reject/resolve in a ref and settle it on replace/unmount; fix docs; warn once.

### T2-066 · medium · reset password ignores PKCE `?code=` links (needs verification)

- `components/auth/reset-password-form.tsx:61-108` handles only `#access_token&type=recovery` or an existing session; `app/actions/auth.ts:109-114` sends `redirectTo: …/reset-password`; nothing exchanges `?code` on that path. Live check: request a reset and read the landing URL.
- Fix: `exchangeCodeForSession(code)` when present, or `redirectTo` `/auth/supabase?next=/reset-password`.

### T2-067 · low · auth details

- `reset-password-form.tsx:147` `lg:text-left` → `lg:text-start` (only physical class in this part).
- `auth-components.tsx:197` `bg-black/40`, `:135` `text-[8px]`; `contact-options.tsx:34-35` white on WhatsApp green in the night theme (~2:1).
- `© 2025 NNH AI Studio.` hardcoded and stale: `login-form.tsx:86`, `forgot-password-form.tsx:99`, `reset-password-form.tsx:185`.
- "Remember me" does nothing (`sign-in-form.tsx:51,219-233`).
- Google OAuth error leaves the spinner on forever (`sign-in-form.tsx:84-97`, `sign-up-form.tsx:115-128`: `signInWithOAuth` returns `{ error }`, never throws).
- Sign-up has no server rate limit (`app/actions/auth.ts:186-242`); `acceptTerms` never sent or recorded; forgot-password limited per email only (T1 to own the action side).
- Timers not cleared on unmount: `sign-in-form.tsx:61`, `reset-password-form.tsx:118`, `handoff-prompt.tsx:49`.
- `login-form.tsx:31-34` builds its own `createBrowserClient(env!, env!)` per render instead of `lib/supabase/client.ts`.

### T2-068 · low · media uploader

- `components/locations/media-uploader.tsx:66-72` rejected drops return silently (use `onDropRejected`); `:53-54,225` min dimensions shown but never checked; `:22-29,121` 7-member `MediaCategory`, anything but COVER uploads as LOGO; `:279` Cancel keeps stale preview; `:171-173,245-252` icon-only buttons unlabeled; error card `:265-272` lacks `role="alert"`; `:257` hardcoded `KB`.

### T2-069 · low · blog/changelog a11y and Arabic plurals

- `blog-list.tsx:41,56` `aria-pressed` on links → `aria-current`; `blog-post.tsx:56` breadcrumb `<nav>` unlabeled, no `aria-current`; `blog-post.tsx:161,180` `h4` straight after `h1`; `blog-card.tsx:22`, `blog-post.tsx:117` and the auth logos repeat adjacent text in `alt`.
- `changelog/timeline-item.tsx:86-108` prints the count separately before an Arabic plural that already encodes 1 and 2 ("1 ميزة جديدة", "2 ميزتان جديدتان"). Fix: put `#` inside the ICU message for few/many/other only.

### T2-070 · low · `useAIAccess` sends English users to Arabic pricing

- `hooks/use-ai-access.ts:97,105` `router.push("/pricing")` — Arabic is the unprefixed public locale (`lib/i18n/site-locale.ts`). Fix: `useLocalizedHref()("/pricing")`. Inline `options` object in deps makes callbacks unstable; `showUpgradeToast`, `goToUpgrade`, `lastError` have no consumer.

### T2-071 · low · locale negotiation and missing-key fallback

- `i18n/request.ts:45-55` ignores Accept-Language `q` values (`en;q=0.1, ar;q=0.9` → en); no `onError`/`getMessageFallback`, so a missing key shows its path in production (this is how T2-001 surfaces). Dashboard defaults to `en` while public pages default to `ar` (intended, undocumented).
- Fix: sort by q (or `@formatjs/intl-localematcher`); `getMessageFallback` to English.

### T2-072 · low · chat input sends during IME composition

- `components/chat-widget/chat-input.tsx:45-50`. Fix: `&& !e.nativeEvent.isComposing`.

### T2-073 · info · part B cleanup

- Dead props: `locale` in `QuickActions`, `ChatInput`, `TypingIndicator`, `HandoffPrompt`, `ChatMessages`; `TimelineItem` `index`; `WidgetContext.open`; unused `useWidgetChat` returns (`error`, `sessionId`, `clearMessages`, `openContactOptions`, `closeContactOptions`). No zero-importer exports.
- Single-page pieces in `components/<area>/` against the 2026-10-23 addendum: `components/locations/media-uploader.tsx` (only `locations/[id]/profile/_components/branding-section.tsx`), `components/changelog/*` (only `app/changelog/page.tsx`), `BlogList`/`BlogHeader`/`BlogPostView`; `components/auth/signup-form.tsx` is a 14-line wrapper.
- `changelog-layout.tsx:1`, `timeline-item.tsx:1` needlessly `"use client"` (ships `changelogData` to the browser).
- `locations/empty-state.tsx:57,89,104,109,125,131` double icon spacing (`me-2` inside `gap-2`).
- MDX: `mdx-components.tsx:68-95` passes any non-http href (incl. `javascript:`) to `LocalizedLink`; content is repo-authored and `next-mdx-remote@6` blocks JS expressions, so low; harden with a scheme allow-list.
- Assistant output in the widget renders as plain text (`chat-messages.tsx:58-60`): no XSS; markdown shows raw.
- Widget also shows on `/login`, `/signup`, `/reset-password`: confirm intended.
- `useDebounce` correct; `useUserPlan` correct (cancelled flag) but each of 3 consumers fetches separately.

---

## Part D — content/ (8 MDX posts + 2 .gitkeep) and public/ (22 files)

Verified by me after the reader: T2-074 (`public/maintenance.html:862-904` stats and testimonial; `:1070` posts to `/api/waitlist`; `app/api/` has no `waitlist`; no code references the file), T2-075 (`content/blog/en/how-to-respond-to-google-reviews.mdx:3,16` "30+"), T2-080 (`md5` identical for `favicon.ico`, `favicon-16x16.png`, `nnh-logo.png`), T2-082 (`app/robots.ts` disallows `/_next/`). The live 200 for `/maintenance.html` and the Google help-page wording are the reader's fetches on 2026-12-17, not repeated.

### T2-074 · high · `public/maintenance.html` is public, fabricated and broken

- Evidence: `:864` "500+ Businesses Waitlisted", `:870` "10K+ Reviews Managed", `:876` "99.9% Uptime Guarantee", `:882` "< 3s AI Response Time", `:20` "Join 500+ businesses"; fake testimonial `:890-904` ("Beta Tester, Restaurant Chain Owner"); unbuilt "Smart Q&A Management" `:810-825`; "Public Launch - Q1 2025" `:755`, `© 2025` `:971`, "GMB" `:17,28,784`; Arabic uses "جوجل" (`:776,836`); form posts to `/api/waitlist` (`:1070`), which does not exist; `console.error` at `:1101`. Not referenced by any code. Reader saw it live: `https://nnh.ae/maintenance.html` → 200.
- Impact: a crawlable page on the production domain with a fake testimonial and invented numbers — the exact legal and ads-policy risk named in `2026-10-22-no-fabricated-claims.md`; every signup on it fails.
- Fix: delete the file (no importers). If a maintenance page is needed, build it in the app with real copy and `noindex`.
- Note: the reader rated it critical; rated high here because it is a claims/legal risk, not data exposure or an outage (plan severity definitions). Owner may raise it.

### T2-075 · high · blog claims that are false or invented

- `en/how-to-respond-to-google-reviews.mdx:3,16` "30+ templates" — the post has 15 (5 positive `:50-68`, 5 negative `:85-103`, 5 neutral `:117-135`).
- `:22` "35% more revenue … That's not a correlation — it's causation" (no source; invented causation).
- "Google has explicitly confirmed review responses are a ranking factor" + quote: `how-to-respond…:24,237`, `en/local-seo-ranking-factors.mdx:144,146`. Google's current help page (support.google.com/business/answer/7091, reader fetch) says replies "can help your business stand out" — no ranking confirmation, and the quote no longer matches.
- Fix: "15 templates"; delete the causation line; rephrase to Google's actual wording with a link.

### T2-076 · high · ~25 unsourced statistics, one internal contradiction

- `en/google-business-profile-optimization-guide.mdx:19,49,72`; `en/how-to-respond-to-google-reviews.mdx:22,26,177` (incl. invented product figure "50-review backlog from a 2-hour task to a 10-minute"); `en/local-seo-ranking-factors.mdx:90,109,146,227,446`; `en/what-is-google-business-profile.mdx:48-52,148,308`; `ar/google-posts-offers-events.mdx:14`. Contradiction: GBP share of Local Pack "50-60%" (`local-seo…:446`) vs "32%" (`what-is…:308`).
- Fix: cite primary source + year for each figure or delete it; remove the 50-60% figure and the product time claim.

### T2-077 · medium · blog product claims beyond what is built

- `en/what-is-google-business-profile.mdx:318` "handles reviews, posts, and optimization automatically" (auto-reply is paid: `lib/config/subscription-plans.ts:159`; no automatic optimization found); `en/how-to-respond-to-google-reviews.mdx:251` "Try … free — our AI learns your brand voice" (`aiLearning: false` on free, `:165`); `ar/google-business-profile-guide.mdx:174` "مزامنة التعديلات عبر عدّة مؤسسات" (no multi-location edit action; `bulkPosting` flag unused — owner to confirm); `how-to-respond…:180-181` "24/7", "500 locations" untested.
- Fix: reword to what exists ("drafts replies for you to approve, schedules posts, audits your profile"); mark Pro-only features.

### T2-078 · medium · outdated or wrong GBP facts in posts

- Messaging (ended July 2024, reader's knowledge): `en/what-is…:137`, `ar/google-business-profile-guide.mdx:116`. Q&A (retirement per third-party sources only): `en/what-is…:32,134,246,260-262`, `en/local-seo…:382`, `ar/google-business-profile-guide.mdx:32`. Mobile-Friendly Test retired: `en/local-seo…:233`. "What's New" / "GBP Insights" naming: `optimization-guide:64,87`, `local-seo…:82,83,471`. Event post lifetime `what-is…:218`; "150–300 words" vs 1,500-char limit `:213`; "up to 10" secondary categories `local-seo…:43` vs "9" elsewhere; four data aggregators incl. Neustar/Factual `local-seo…:319,325`; "exact legal business name" `optimization-guide:25` (Google asks for the real-world name).
- Needs verification (no source): `ar/ramadan-hours-google.mdx:28,32`, `en/what-is…:92`, `en/local-seo…:57,362-372`.
- Fix: correct or delete each line; owner to confirm the Q&A/chat status with Google's own notices.

### T2-079 · medium · review-request advice that reads as review gating

- `ar/reply-to-google-reviews.mdx:93` "لتسهيل تقييم العملاء الراضين"; `en/google-business-profile-optimization-guide.mdx:45` "right after a positive interaction"; `en/local-seo-ranking-factors.mdx:115` "peak satisfaction moments", `:164` "naturally steer the conversation". Google forbids selectively soliciting positive reviews.
- Fix: "ask every customer"; ar "لتسهيل تقييم جميع العملاء"; delete the steering line. (Incentive warnings are correct: `what-is…:161`, `ar reply:94`, `local-seo…:139`.)

### T2-080 · medium · all six icon files are one 800×800 PNG

- `favicon.ico`, `favicon.png`, `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png`, `nnh-logo.png`: identical md5 `23f945ac…`, 43,416 bytes each; `app/layout.tsx:97-98,100` declares 32, 16 and 180 px; `favicon.ico` is PNG data.
- Fix: real 16/32/180 assets (or `app/icon.png` / `app/apple-icon.png` conventions) and a real `.ico`; keep `nnh-logo.png`.

### T2-081 · low · public assets and blog SEO hygiene

- `og-image.png` 2400×1260, 288 KB, declared 1200×630 (`app/layout.tsx:81-83`), reused as `priority`+`unoptimized` cover on 4 posts (`blog-post.tsx:115-121`); `public/blog/google-business-profile-optimization-guide/cover.jpg` is orphaned while its own post uses og-image.
- Arabic posts with `category: "posts"` / `"hours"` render raw English (no labels in `lib/blog-ui.ts:50-69`).
- Titles + `%s | NNH AI Studio` reach 69–82 chars; three en descriptions 165–173 chars; thin `optimization-guide` (648 words) overlaps `what-is…` (3,399 words); Arabic posts have no internal links.
- Arabic wording calques: `ar/google-business-profile-guide.mdx:138` "لم تلتقِ بتوقعاتك" → "لم تكن على مستوى توقعاتك"; `ar/google-posts-offers-events.mdx:75` "مطاعم الضيافة" → "المطاعم". Otherwise the Arabic follows the style guide.

### T2-082 · high (cross-slice, app/ is T1's) · robots blocks `/_next/`

- `app/robots.ts` disallows `/_next/` (plus `/login/`, `/signup/` with trailing slashes that do not match the real paths).
- Impact: Google cannot fetch the JS/CSS chunks it needs to render pages — affects every public page's indexing and rendering.
- Fix: remove `/_next/`; drop the trailing slashes. Reported here because the reader found it; T1 owns the file.

### T2-083 · info · part D clean checks

- No raw HTML/JSX/expressions in MDX; no duplicate slugs; all internal links resolve; all 6 SVGs pass `xmllint` with no scripts or external refs; every static asset path referenced in code exists in `public/`; `maintenance.html` `innerHTML` only uses static `data-*` values (no XSS).
- `public/f03f3e5a72ea73c3a6a7388d4b0e0c5a.txt` is an IndexNow key (commit 9e722d48); no submitting code in repo — owner to confirm it is still used.
- No `llms.txt`, `security.txt` or web manifest (optional).

### public/ inventory

| Path                                                                 | Type     | Bytes     | Size        | Referenced by                                                                                                                     |
| -------------------------------------------------------------------- | -------- | --------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------- |
| apple-touch-icon.png                                                 | PNG      | 43,416    | 800×800     | app/layout.tsx:100                                                                                                                |
| blog/google-business-profile-guide/cover.jpg                         | JPEG     | 83,560    | 1200×630    | content/blog/ar/google-business-profile-guide.mdx:9                                                                               |
| blog/google-business-profile-optimization-guide/cover.jpg            | JPEG     | 84,204    | 1200×630    | ORPHAN                                                                                                                            |
| blog/how-to-respond-to-google-reviews/cover.jpg                      | JPEG     | 87,281    | 1200×630    | content/blog/en/how-to-respond-to-google-reviews.mdx:9                                                                            |
| blog/local-seo-ranking-factors/cover.jpg                             | JPEG     | 84,187    | 1200×630    | content/blog/en/local-seo-ranking-factors.mdx:9                                                                                   |
| blog/what-is-google-business-profile/cover.jpg                       | JPEG     | 86,941    | 1200×630    | content/blog/en/what-is-google-business-profile.mdx:9                                                                             |
| f03f3e5a72ea73c3a6a7388d4b0e0c5a.txt                                 | text     | 32        | –           | IndexNow key path (external)                                                                                                      |
| favicon-16x16.png                                                    | PNG      | 43,416    | 800×800     | app/layout.tsx:98                                                                                                                 |
| favicon-32x32.png                                                    | PNG      | 43,416    | 800×800     | app/layout.tsx:97                                                                                                                 |
| favicon.ico                                                          | PNG data | 43,416    | 800×800     | browser default; middleware.ts:18                                                                                                 |
| favicon.png                                                          | PNG      | 43,416    | 800×800     | app/layout.tsx:96,101                                                                                                             |
| maintenance.html                                                     | HTML+JS  | 33,485    | 1,128 lines | ORPHAN in code, served live (T2-074)                                                                                              |
| nnh-logo.png                                                         | PNG      | 43,416    | 800×800     | app/layout.tsx:121, site-header.tsx:101, site-footer.tsx:55, header.tsx:99,123, login-form.tsx:42, lib/email/layout.ts:16 (+more) |
| og-image.png                                                         | PNG      | 288,116   | 2400×1260   | app/layout.tsx:81,92; 4 blog posts                                                                                                |
| platforms/{apple,bing,facebook,foursquare,instagram,tripadvisor}.svg | SVG      | 523–2,081 | 24×24       | lib/listings/platforms.ts:47 (dynamic)                                                                                            |
| platforms/fresha.png                                                 | PNG      | 4,243     | 180×180     | lib/listings/platforms.ts:34-37,47                                                                                                |
| platforms/twogis.png                                                 | PNG      | 2,551     | 136×136     | lib/listings/platforms.ts:34-37,47                                                                                                |

---

## Part E — messages/en.json and messages/ar.json copy (4,239 + 4,239 lines, read side by side)

Verified by me after the reader: T2-084 (`app/onboarding/_components/handle-sync-complete.ts:96-122` prints the ✓ lines after `delay()` only; `messages/en.json:397` "19 FAQ entries created"), T2-085 (`app/pricing/_components/pricing-content/pro-plan-card.tsx:68` renders `most_popular`), T2-087 (`app/actions/stripe.ts:160-170` checkout sets no trial; no `trial_period_days` anywhere), T2-091 (`action_errors.p_database_error` en "Database error: {detail}", ar drops `{detail}`).
Automated (reader, `@formatjs/icu-messageformat-parser@3.5.1`, all 3,991 keys): rich-tag diffs 0, select diffs 0, Eastern digits 0, "جوجل"/"غوغل" 0, colloquial words 0; ICU parse failures only in intentional spintax keys `review_templates.content_placeholder*`/`spintax_hint` (2655-2659, read via `t.raw` in `template-builder-content.tsx:56-68`; plain `content_placeholder` would throw if ever read with `t()`).

### T2-084 · high · onboarding shows fake progress with a fixed number

- Keys `onboarding.terminal_faq_created` (397, "19 FAQ entries created" / "تمّ إنشاء 19 سؤالًا وجوابًا شائعًا") and siblings `terminal_business_type_detected`, `voice_configured`, `policies_applied`, `embeddings_generated`, `keywords_extracted`, `signature_generated` (393-401).
- Evidence: `handle-sync-complete.ts:96-122` logs each ✓ after a timer; no real step is awaited; "19" is the same for everyone.
- Impact: fabricated claim shown to every new customer (`2026-10-22-no-fabricated-claims.md`).
- Fix: show each line only when the real step returns, with real ICU-plural counts; or replace with neutral "Setting up your assistant…" / "جارٍ إعداد المساعد…".

### T2-085 · high · "Most Popular" badge

- `pricing_page.most_popular` (890, "الأكثر رواجًا") rendered at `pro-plan-card.tsx:68`. The decision names this exact badge as banned.
- Fix: remove, or a factual label ("Recommended for 1+ locations").

### T2-086 · high · unbuilt features on /features without "Coming soon"

- `features.main_multiloc_b4` (271) "Role-based access" (no roles table; `/pricing` marks team "Coming soon"); `features.add_post_desc` (277) scheduling posts weeks ahead (`scheduleMode` only in `lib/validations/post.ts`, no UI/worker); `features.add_hours_desc` (283) bulk hours in one click (no code found, grep only); `home_v3.features.posts_body` (3686) "scheduled once you approve". Used at `app/features/features-content.tsx:52,71,96`.
- Fix: "Coming soon"/"قريبًا" pill (pricing's `comingSoon` pattern) or remove; posts → "published once you approve".

### T2-087 · high · a "Free Trial" that does not exist

- `features.cta_trial` (258) "Start Free Trial" (`features-content.tsx:118,203`); `onboarding.welcome_badge_free` (326) "Free Trial" (`welcome-screen.tsx:113`). The product has a permanent Free plan; Stripe checkout sets no trial.
- Fix: "Start free" / "ابدأ مجانًا" (matches `home_v3.start_free`); "Free plan" / "الباقة المجانية".

### T2-088 · medium · pricing FAQ says month-to-month only (also in JSON-LD)

- `pricing_page.faq_a3` (877) vs existing yearly billing ($190/$120); text reused in FAQPage JSON-LD `app/pricing/page.tsx:51`.
- Fix: "No contracts. Pay monthly or yearly, and cancel anytime with no penalties." / "لا توجد عقود. ادفع شهريًا أو سنويًا، ويمكنك الإلغاء في أي وقت دون رسوم."

### T2-089 · medium · overclaims in pricing/feature copy

- "24/7 Monitoring" (`pricing_page.highlight_monitoring_*`, 900-901) while sync is hourly (Pro) / daily (Free) → "Automatic review sync".
- Agency "includes white-label reports and API access" (`faq_page.g3_a3`, 3855) — plan flags only, `/pricing` marks them Coming soon → append "(coming soon)".
- "dominate local search" / "لتصدُّر نتائج البحث المحلي" (`features.hero_title_line2`, 256) — ranking promise → "stand out in local search" / "لتعزيز ظهورك في البحث المحلي".
- "Enterprise Security" (`onboarding.welcome_feature_3_title` 321, `feature_security` 331) — only AES-256-GCM token encryption verified (`lib/crypto/token-cipher.ts:90`) → "Encrypted Google access".
- `seo.pricing_description` (3298) EN "Pro from $19/month per location" misstates pricing ($12 per additional); `seo.alternatives_slug_title` (3311) "Best {tool} Alternative" superlative; `faq_page.g1_a4` (3831) / `landing.faq_a3` (1047) EN overclaims Gulf-dialect support (AR is modest).
- Owner to confirm (overlaps T2-050): `pricing_page.feature_dedicated_manager` / `feature_custom_integrations` (886-887) shown as included.

### T2-090 · medium · missing Arabic plurals

- `locations.showing_locations` (+ duplicate `_plural`, en 1444-1445 / ar 1441-1442); `assistant_reports.monthly_report_standing` (4194); `posts_tab.side_reminder` (2956, "مضت {days} يومًا" wrong for 1, 2, 3-10; EN also not pluralised).
- Fix: full ICU plural (one/two/few/many/other), e.g. `{days, plural, one {مضى يوم واحد} two {مضى يومان} few {مضت # أيام} many {مضى # يومًا} other {مضى # يوم}} على آخر مشاركة لك.`; delete the duplicate `_plural` key.

### T2-091 · medium · `action_errors.p_database_error` placeholder mismatch

- en "Database error: {detail}" (3426) / ar drops `{detail}`. Recommended: remove `{detail}` from EN too so raw DB errors never reach users (the Arabic is the safer behaviour).

### T2-092 · medium · "location" translated as a map location in settings

- `settings.location_settings` (1682), `danger_zone_desc` (1704), `remove_location` (1705), `remove_location_confirm_title` (1706), `yes_remove_location` (1715), `location_removed` (1717), `failed_to_remove` (1720), `expired_google_banner_title` (1727) use "الموقع الجغرافي" / "موقع المؤسسة"; the rest of the app uses "المؤسسة". On a destructive "remove" action this misleads.
- Fix: "إزالة المؤسسة", "إعدادات المؤسسة", "إزالة هذه المؤسسة من NNH AI Studio".

### T2-093 · medium · garbled Arabic in the privacy policy

- `legal.privacy_section1_content` (1955): `(المشار إليه بضمير "نحن" أو "نا" الفاعلين أو "الخاص بنا")`.
- Fix: "يلتزم NNH AI Studio (ويُشار إليه فيما يلي بـ«نحن») بحماية خصوصيتك…". `legal.last_updated` "January 2025" not verified against the real policy.

### T2-094 · low · Arabic plural form errors and counts without plurals

- `agent.quota_remaining_replies` (2414) `other {# ردًّا}` → `other {# ردّ}`; `review_templates.reason_tight_rating_range` (2683), `reason_rating_range` (2684), `routing_range_stars` (2812) `two {# نجمة}` → `two {نجمتين}`; `changelog.bug_fixes` (134) `two {إصلاحا خطأين}` → `two {إصلاحان}`; `agent.urgent_alerts_more` (2218) inconsistent "+"; `posts_tab.quota_ai_left` (2990) `=0` "لا شيء".
- No plural at all: `overview_hub.assistant_quota` (3484), `performance_chart_aria` (3481), `audit_checks_fine` (3471), `reviews_star_aria` (3453, "1 نجوم"), `media_tab.start_upload` (3023; EN "Upload 1 Photos").
- English needing ICU plural: `semanticSearch.used_times` (237) and siblings, `insights.showing_hidden_keywords` (639), `reviews_page.seen_all_reviews` (793), `header.new_this_week` (298), split `locations.time_*_ago`/`_plural`, `locations.manage_n_locations`, `attributes.unsaved_changes`.
- `posts_tab.ai_writes_depleted` (2933) hardcodes "5" while code passes `{limit}` (`ai-writer.tsx:195`).

### T2-095 · low · Arabic meaning errors

- `owner.critical` (458) "مهم جدًا" → "حرج"; `semanticSearch.embedding_stats_desc` (216) "الموجّهة" → "المتّجهية"; `onboarding.terminal_profiles` (391) "ملفات شخصية" → "حسابات التواصل الاجتماعي"; `landing.hero_description` (1034), `features_description` (1036) lounges become cafes; `locations.label_eg_christmas_day` (ar 1252) Christmas → "رأس السنة" (should be "يوم عيد الميلاد"); `reviewLink.email_subject` (2028); `settings.billing_portal_error` (1628) "مدخل" → "بوابة الفوترة"; `posts_tab.note_placeholder` (2926), `media_tab.photo_description_placeholder` (3053) examples differ from EN; `owner.combined_health_score` (457).

### T2-096 · low · wording, register and consistency

- `reviews_page.click_reviews_to_select` (763) ASCII quotes → «»; `listings.mark_done` (3899) reads as a status; `landing_v2.scene.venues.restaurant.review` (3178) colloquial sample quote ("أكيد راجعين"), `salon.post_schedule` feminine "احجزي"; `agent.upgrade_cta` (2163) "$19" (guide: "19 دولارًا"); `pricing_page.per_month`/`per_year` (881) "/شهريًا" → "/شهر"; T2-047 `+$12شهريًا` has the same root.
- "Negative" is 1–3 stars in `auto_reply_settings.scope_negative_desc`, `reviews_page.filter_negative_label`, `landing.faq_a2` but 1–2 in `settings.negative_stars` (1696), `settings_notifications.urgent_*`, `review_templates.coverage_negative` — pick one.
- `action_errors.p_cooldown_hours`/`_hours_only` (3421-3422) "syncs every 6 hours" is the manual cooldown (`lib/sync/cooldown.ts:9-10`); automatic sync is daily.
- `chatWidget.handoff_response_time` (2609) "within 24 hours" (firm) vs `contact.response_time_value` "Usually within 24 hours".
- Ranking-cause wording to soften to "can help": `posts_tab.verdict_never`/`verdict_stale` (2979-2980), `locations.missing_attributes_lower_ranking` (1269), `improves_local_seo_ranking` (1242), `landing_v2.check.diff_fresh_old` (3285). Timing claims: see T2-051.
- Password minimum 6 vs 8 in `auth.*` (104 vs 105) — same root as T2-056.
- EN missing final periods: `faq_page.g3_a4` (3857), `pricing_page.faq_a1` (873).

### T2-097 · info · Arabic terminology to unify

- Plan: باقة (guide) vs خطة (`owner_customers.*`, `contact.subject_enterprise` 162, `action_errors.manual_plan_*` 3414-3419).
- Brand DNA: five wordings (هوية العلامة التجارية recommended); `assistant_reports.posting_plan_intro` (4100) keeps "Business DNA" in Latin.
- Footer and common pairs: من نحن/لمحة عنّا, اتصل بنا/التواصل, الأحكام والشروط/بنود الخدمة, آخر التحديثات/سجل التغييرات, مرات الظهور/المشاهدات, التحليلات/الإحصاءات, الحدث/الفعالية, فحص/تدقيق, الزوار/العملاء, محذوفة/المُزالة.
- Google's grammatical gender mixed: feminine at 3036, 3255, 3264, 4110, 4176; masculine at 3122, 3962, 3965, 4230, 4231 (Google's own Arabic help uses feminine).
- «» vs "" mixed; "أولاً" (4230) vs "أولًا"; "يتم" without shadda (4219).
- Sample placeholder uses "WOO Club", a real venue name, inconsistently ("فريق The WOO Club" vs "فريق WOO Club").
- Junk code-as-copy keys (also in T2-011): `locations.0_up_performancedata_*` (1105-1106), `openminutes_currentminutes`, `opentime_*` (1301-1303), `closes_closeformatted` (1161, contains `${closeFormatted}`), `add_any_additional_information` (1113, contains `&#10;`, truncated).
- `lib/sync/cooldown.ts:86` has a user-facing English string outside the message files (T3).
- Verified correct by the reader: yearly "2 months free" ($190 vs $228), $19 + $12 pricing, Free 15 replies / 20 chat messages, daily/hourly sync, 6 h / 10 min manual cooldown, AES-256 claim, Monday weekly email, Pro 4–5★ auto-reply, 750-char description limit.

---

## Cross-thread checks

- T3-46 / T1-XT-1 (open redirect): same issue as T2-054; the slice-wide sink sweep is recorded there. One fix in `lib/auth/redirect-utils.ts` covers all three IDs.
- T1-DATA-4 / T1-DASH-2 (support@nnh.ai vs support@nnh.ae): grep of components/, hooks/, i18n/, messages/, content/, public/ for `@nnh.*` and `nnh.ai` finds only `support@nnh.ae` (`components/marketing/site-footer.tsx:29,69,73`, `components/chat-widget/handoff-prompt.tsx:84`, `messages/{en,ar}.json:1974,3870`, `public/maintenance.html:960,973`). No `nnh.ai` in this slice.
- T1 confirmed (2026-12-18) and mapped: T2-001 = T1-XT-5, T2-082 = T1-XT-6 (+ T1-API-11 trailing slashes), full message bundle = T1-XT-7, T2-084 = T1-DATA-5, T2-054 = T1-XT-1. Severity differs: T1 rates T2-001 and T2-082 medium, here high (T2-001 breaks the assistant's review-reply journey; T2-082 affects rendering of every public page for Google). Captain to reconcile.
- Reported for other owners: T2-082 (`app/robots.ts`, T1), T2-001 caller (`assistant-client.tsx`, T1), T2-084 (`handle-sync-complete.ts`, T1), T2-054 root cause and `lib/sync/cooldown.ts:86` English string (T3), `app/layout.tsx:112,159` full message bundle to every client (T1/perf, see T2-011).

## Coverage

Every first-party text file in scope was read in full (by me or a read-only sub-agent, each line range recorded below); every binary was checked with `file`, `sips`, `md5`, size and reference grep.

| Part                                                                                | Files | Lines                            | Reader                              |
| ----------------------------------------------------------------------------------- | ----- | -------------------------------- | ----------------------------------- |
| A components/ui, layout, i18n, seo, theme-provider, components.json                 | 46    | 3,439                            | sub-agent A, spot-checked           |
| B components/auth, blog, changelog, chat-widget, locations, hooks/, i18n/request.ts | 42    | 4,925                            | sub-agent B, spot-checked           |
| C components/marketing                                                              | 40    | 3,268                            | sub-agent C, spot-checked           |
| D content/ (8 MDX + 2 .gitkeep), public/ (22)                                       | 32    | 1,719 MDX + 1,128 HTML + SVG/txt | sub-agent D, spot-checked           |
| E messages/en.json, messages/ar.json                                                | 2     | 4,239 + 4,239                    | sub-agent E (copy), me (keys/usage) |

Expected vs covered: `git ls-files components hooks i18n messages content public components.json` = 162 files; 162 covered. Limitation: `public/maintenance.html` lines 61-699 are CSS, grepped for `url(`, `@import`, `script` rather than read line by line.

### Files reviewed

- `components.json` (24 lines)
- `components/auth/auth-components.tsx` (317 lines)
- `components/auth/auth-frame.tsx` (25 lines)
- `components/auth/forgot-password-form.tsx` (234 lines)
- `components/auth/login-form.tsx` (102 lines)
- `components/auth/login-form/sign-in-form.tsx` (252 lines)
- `components/auth/login-form/sign-up-form.tsx` (356 lines)
- `components/auth/login-form/sign-up-success.tsx` (33 lines)
- `components/auth/reset-password-form.tsx` (336 lines)
- `components/auth/reset-password-form/password-reset-success.tsx` (37 lines)
- `components/auth/reset-password-form/verification-error-state.tsx` (40 lines)
- `components/auth/reset-password-form/verifying-token.tsx` (24 lines)
- `components/auth/signup-form.tsx` (14 lines)
- `components/blog/blog-card.tsx` (57 lines)
- `components/blog/blog-header.tsx` (23 lines)
- `components/blog/blog-list.tsx` (83 lines)
- `components/blog/blog-post.tsx` (217 lines)
- `components/blog/mdx-components.tsx` (225 lines)
- `components/changelog/changelog-layout.tsx` (110 lines)
- `components/changelog/index.ts` (2 lines)
- `components/changelog/localize.ts` (15 lines)
- `components/changelog/timeline-item.tsx` (150 lines)
- `components/chat-widget/chat-bubble.tsx` (25 lines)
- `components/chat-widget/chat-header.tsx` (38 lines)
- `components/chat-widget/chat-input.tsx` (99 lines)
- `components/chat-widget/chat-messages.tsx` (64 lines)
- `components/chat-widget/chat-widget.tsx` (32 lines)
- `components/chat-widget/chat-window.tsx` (75 lines)
- `components/chat-widget/contact-options.tsx` (57 lines)
- `components/chat-widget/handoff-prompt.tsx` (160 lines)
- `components/chat-widget/index.ts` (2 lines)
- `components/chat-widget/quick-actions.tsx` (64 lines)
- `components/chat-widget/typing-indicator.tsx` (36 lines)
- `components/chat-widget/widget-provider.tsx` (56 lines)
- `components/i18n/localized-link.tsx` (21 lines)
- `components/layout/dashboard-footer.tsx` (36 lines)
- `components/layout/header.tsx` (235 lines)
- `components/layout/mobile-sidebar-content.tsx` (113 lines)
- `components/layout/notifications-dropdown.tsx` (182 lines)
- `components/layout/search-command.tsx` (176 lines)
- `components/layout/system-status.tsx` (114 lines)
- `components/locations/empty-state.tsx` (151 lines)
- `components/locations/media-uploader.tsx` (313 lines)
- `components/marketing/blueprint/cta-circle.tsx` (49 lines)
- `components/marketing/blueprint/eyebrow.tsx` (17 lines)
- `components/marketing/blueprint/flow-diagram.tsx` (53 lines)
- `components/marketing/blueprint/hairline-columns.tsx` (40 lines)
- `components/marketing/blueprint/hairline-faq.tsx` (39 lines)
- `components/marketing/blueprint/hairline-rows.tsx` (24 lines)
- `components/marketing/blueprint/headline.tsx` (42 lines)
- `components/marketing/blueprint/page-hero.tsx` (79 lines)
- `components/marketing/blueprint/section-frame.tsx` (73 lines)
- `components/marketing/blueprint/section-header.tsx` (33 lines)
- `components/marketing/blueprint/split-section.tsx` (41 lines)
- `components/marketing/blueprint/split-title.ts` (15 lines)
- `components/marketing/blueprint/step-strip.tsx` (38 lines)
- `components/marketing/hero-v2/phone-scene.tsx` (195 lines)
- `components/marketing/hero-v2/phone-scene/action-buttons-row.tsx` (62 lines)
- `components/marketing/hero-v2/phone-scene/drafting-panel.tsx` (103 lines)
- `components/marketing/hero-v2/phone-scene/event-post-card.tsx` (59 lines)
- `components/marketing/hero-v2/phone-scene/hours-chip.tsx` (48 lines)
- `components/marketing/hero-v2/phone-scene/notification-overlay.tsx` (55 lines)
- `components/marketing/hero-v2/phone-scene/phone-frame.tsx` (43 lines)
- `components/marketing/hero-v2/phone-scene/photo-strip.tsx` (43 lines)
- `components/marketing/hero-v2/phone-scene/profile-header.tsx` (91 lines)
- `components/marketing/hero-v2/phone-scene/reviews-block.tsx` (133 lines)
- `components/marketing/hero-v2/phone-scene/scene-timing.ts` (15 lines)
- `components/marketing/hero-v2/phone-scene/updates-section.tsx` (84 lines)
- `components/marketing/hero-v2/phone-scene/use-venue-cycle.ts` (212 lines)
- `components/marketing/hero-v2/phone-scene/venues.ts` (7 lines)
- `components/marketing/hero-v2/venue-check-result.tsx` (343 lines)
- `components/marketing/hero-v2/venue-check.tsx` (349 lines)
- `components/marketing/home/faq.tsx` (33 lines)
- `components/marketing/home/features.tsx` (42 lines)
- `components/marketing/home/flow-cards.tsx` (63 lines)
- `components/marketing/home/hero.tsx` (44 lines)
- `components/marketing/home/how-it-works.tsx` (40 lines)
- `components/marketing/home/pricing-strip.tsx` (141 lines)
- `components/marketing/home/steps.tsx` (25 lines)
- `components/marketing/index.ts` (2 lines)
- `components/marketing/site-footer.tsx` (196 lines)
- `components/marketing/site-header.tsx` (257 lines)
- `components/marketing/social-button.tsx` (40 lines)
- `components/seo/google-tag-manager.tsx` (43 lines)
- `components/seo/json-ld.tsx` (14 lines)
- `components/theme-provider.tsx` (24 lines)
- `components/ui/accordion.tsx` (56 lines)
- `components/ui/alert-dialog.tsx` (177 lines)
- `components/ui/alert.tsx` (59 lines)
- `components/ui/avatar.tsx` (54 lines)
- `components/ui/badge.tsx` (49 lines)
- `components/ui/button.tsx` (101 lines)
- `components/ui/card.tsx` (88 lines)
- `components/ui/checkbox.tsx` (30 lines)
- `components/ui/collapsible.tsx` (38 lines)
- `components/ui/command.tsx` (94 lines)
- `components/ui/dialog.tsx` (202 lines)
- `components/ui/dropdown-menu.tsx` (85 lines)
- `components/ui/empty-state.tsx` (50 lines)
- `components/ui/icon-chip.tsx` (42 lines)
- `components/ui/infinite-list.tsx` (103 lines)
- `components/ui/input.tsx` (32 lines)
- `components/ui/label.tsx` (26 lines)
- `components/ui/language-switcher.tsx` (224 lines)
- `components/ui/location-selector-wrapper.tsx` (84 lines)
- `components/ui/popover.tsx` (29 lines)
- `components/ui/progress.tsx` (39 lines)
- `components/ui/radio-group.tsx` (44 lines)
- `components/ui/scroll-area.tsx` (48 lines)
- `components/ui/section-header.tsx` (52 lines)
- `components/ui/select.tsx` (163 lines)
- `components/ui/separator.tsx` (32 lines)
- `components/ui/sheet.tsx` (131 lines)
- `components/ui/skeleton.tsx` (32 lines)
- `components/ui/slider.tsx` (63 lines)
- `components/ui/star-rating.tsx` (49 lines)
- `components/ui/switch.tsx` (28 lines)
- `components/ui/table.tsx` (45 lines)
- `components/ui/tabs.tsx` (55 lines)
- `components/ui/textarea.tsx` (23 lines)
- `components/ui/tooltip.tsx` (30 lines)
- `content/blog/ar/.gitkeep` (0 lines)
- `content/blog/ar/google-business-profile-guide.mdx` (196 lines)
- `content/blog/ar/google-posts-offers-events.mdx` (129 lines)
- `content/blog/ar/ramadan-hours-google.mdx` (110 lines)
- `content/blog/ar/reply-to-google-reviews.mdx` (99 lines)
- `content/blog/en/.gitkeep` (0 lines)
- `content/blog/en/google-business-profile-optimization-guide.mdx` (109 lines)
- `content/blog/en/how-to-respond-to-google-reviews.mdx` (251 lines)
- `content/blog/en/local-seo-ranking-factors.mdx` (507 lines)
- `content/blog/en/what-is-google-business-profile.mdx` (318 lines)
- `hooks/use-ai-access.ts` (122 lines)
- `hooks/use-debounce.ts` (17 lines)
- `hooks/use-server-action.ts` (278 lines)
- `hooks/use-throttled-action.ts` (144 lines)
- `hooks/use-user-plan.ts` (108 lines)
- `hooks/use-widget-chat.ts` (368 lines)
- `i18n/request.ts` (64 lines)
- `messages/ar.json` (4239 lines)
- `messages/en.json` (4239 lines)
- `public/apple-touch-icon.png` (binary, 43416 bytes)
- `public/blog/google-business-profile-guide/cover.jpg` (binary, 83560 bytes)
- `public/blog/google-business-profile-optimization-guide/cover.jpg` (binary, 84204 bytes)
- `public/blog/how-to-respond-to-google-reviews/cover.jpg` (binary, 87281 bytes)
- `public/blog/local-seo-ranking-factors/cover.jpg` (binary, 84187 bytes)
- `public/blog/what-is-google-business-profile/cover.jpg` (binary, 86941 bytes)
- `public/f03f3e5a72ea73c3a6a7388d4b0e0c5a.txt` (0 lines)
- `public/favicon-16x16.png` (binary, 43416 bytes)
- `public/favicon-32x32.png` (binary, 43416 bytes)
- `public/favicon.ico` (binary, 43416 bytes)
- `public/favicon.png` (binary, 43416 bytes)
- `public/maintenance.html` (1128 lines)
- `public/nnh-logo.png` (binary, 43416 bytes)
- `public/og-image.png` (binary, 288116 bytes)
- `public/platforms/apple.svg` (0 lines)
- `public/platforms/bing.svg` (0 lines)
- `public/platforms/facebook.svg` (0 lines)
- `public/platforms/foursquare.svg` (0 lines)
- `public/platforms/fresha.png` (binary, 4243 bytes)
- `public/platforms/instagram.svg` (0 lines)
- `public/platforms/tripadvisor.svg` (0 lines)
- `public/platforms/twogis.png` (binary, 2551 bytes)

## Could not verify (and why)

- Nothing was run in a browser (no approved isolated run): RTL visuals (T2-003/004/005/008/014), focus behaviour, T2-048 overlap, rendered TOC (T2-055 proved in node), contrast ratios.
- Open redirect browser behaviour (T2-054): URL normalisation proved in node; the off-site navigation is from reading Next's router code.
- Live/env/account data (no live-read grant): `NEXT_PUBLIC_WHATSAPP_NUMBER` in Railway (T2-062), Supabase recovery link format (T2-066), accounts with 6–7 char passwords (T2-056), RLS on `reviews`/`locations` for the browser queries (T2-016/017).
- Owner questions: Priority Support, Dedicated Account Manager, Custom Integrations (T2-050/089); multi-location "sync edits" (T2-077); timing claims (T2-051); IndexNow key still used (T2-083); whether example venue names match real venues (T2-053); Badge vs Button destructive style (T2-027).
- External facts taken from the reader without re-fetching: GBP chat end date, Q&A retirement (third-party sources only), Google help-page wording (fetched by the reader 2026-12-17), stat sources (none fetched).
- Unused-key list (T2-011) is static analysis; grep each key once more before deleting.
