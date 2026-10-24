# AGENTS.md: rules for every agent working on NNH AI Studio

This is the single rule file for all agents (Claude, Codex, Copilot, Gemini, helper heads).
`CLAUDE.md` and `.github/copilot-instructions.md` only point here.

## 1. Read before you start

1. `docs/README.md`: where every kind of record lives.
2. `docs/status.md`: where we are, what is next, what waits on the owner.
3. `docs/decisions/`: the owner's decisions. They override everything else, including
   `.ai-docs/` (old, partly wrong, hints only).

## 2. Record everything

- A decision by the owner: new file in `docs/decisions/` (`YYYY-MM-DD-short-topic.md`).
- After each piece of work: update `docs/status.md` and add lines to `docs/log/YYYY-MM-DD.md`.
- Planned work, specs, backlog: `.scratch/<feature>/plan.md` or `spec.md`, with a
  `Status:` line (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix).
- Never leave decisions or progress only in a chat.

## 3. No random files

- Before creating any file, search for an existing one that covers the topic and extend it.
- No new top-level files or folders without the owner's approval.
- No scratch output in the repo (screenshots, reports, dumps, `*.bak`, tool state files).
  Use `/tmp` or `.playwright-mcp/` (git-ignored).
- Delete what your change makes unused (components, routes, helpers, tests, message keys).

## 4. Small files with clear names

- One topic per file. The name says what is inside (`venue-check-result.tsx`, not `utils2.ts`).
- Code files: aim for under 300 lines; never above 400 for new files. Never make an existing
  oversized file bigger; when you do real work in one, split the part you touch.
- Docs: under 150 lines per file.
- Functions under 50 lines; no nesting deeper than 4 levels.

## 5. How we work

- Branch `DEV`: all work lands there. Only the owner's reviewing session commits and pushes to
  `DEV`, after every gate passes and a live check (`docs/decisions/2026-10-24-reviewer-commits-to-dev.md`).
  Implementing agents never commit, push or merge. `main` is merged only on the owner's word
  after testing `DEV` on `localhost:5050`; `main` deploys to nnh.ae.
- Say "fixed" only after the problem was reproduced and the same steps pass afterwards.
  Report what was verified in the app, what only by tests, and what not at all.
- Talk to the owner in Arabic (simple, no jargon). Write code, comments, docs and briefs
  in English. Site copy: English, with full Arabic translation in Google's style
  (`docs/guides/arabic-style-guide.md`).
- No invented claims on the site (numbers, testimonials, badges).
- Visual work: follow `docs/decisions/2026-10-21-design-direction.md`; judge screenshots.

## 6. Commands

- Dev: `pnpm dev` (port 5050). Background jobs locally: `pnpm dev:full` (adds Inngest).
- Checks: `npx tsc --noEmit -p .`, `npx eslint . --quiet`, `npx jest`,
  `bash scripts/ultimate-check.sh`. Production build: `npx next build`.
- Dependencies: Railway uses pnpm 9; after dependency changes run
  `CI=true npx pnpm@9 install --frozen-lockfile`.
- Translations: `pnpm i18n:audit <namespace> <path>` checks keys exist in `messages/en.json`.

## 7. Code patterns

- UI building blocks and where files live: `docs/decisions/2026-10-23-component-organization.md`.
  Colours and sizes come from `styles/tokens/`; buttons from `components/ui/button.tsx`.
- Server-first: Server Actions in `app/actions/`, data loaders in `app/data/`. `/api/` routes
  only for webhooks, callbacks, streaming and public endpoints.
- Server actions use `createSafeAction` / `createPublicAction` (`lib/safe-action.ts`) with a
  Zod schema. Check ownership with `ctx.helpers.verifyLocationOwnership()` and friends; the
  pre-push check rejects actions without it.
- Plan limits: `assertFeature` / `assertQuota` from `lib/billing-gate.ts`.
- No `any`; no `console.log` (use `logger` from `lib/logger.ts`).
- No hardcoded UI strings: use `next-intl` with keys in `messages/en.json` and `messages/ar.json`.
- Independent queries run in parallel with `Promise.all()`.
- URLs from users go through `sanitizeUrl` (`lib/utils.ts`); base URL from `getAppUrl`.
- Database schema: `lib/db/schema.ts`; migrations in `drizzle/`. The browser Supabase client
  is read-only (writes revoked in `drizzle/0063_revoke_client_table_writes.sql`); all writes
  go through the server.
- Google API access tokens: `lib/google/api-client.ts`. Background jobs: `lib/inngest/`.
- Tests: Jest in `tests/unit/`, mocks in `tests/setup.ts` and `tests/mocks/supabase.ts`.
