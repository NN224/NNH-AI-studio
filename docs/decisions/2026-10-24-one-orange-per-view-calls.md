# One orange per view: the four calls the glass rollout left open

Date: 2026-10-24. Decided by: the owner, answering the reviewing session's questions after
Brief C (`.scratch/design-system/glass-rollout-briefs.md`).

## Decision

- **Reviews tab**: the per-row "AI reply" button is the one orange (`default` variant) on every
  review card, compact and full. The bulk "Generate replies" button keeps `default` in selection
  mode. No summary-bar CTA.
- **Draft Approve** (reviews, drafts): stays `outline`, same weight as Reject; the label carries
  the meaning. No filled green anywhere on glass.
- **Attributes tab**: no orange until a change is pending; the Save bar's button is then the one
  orange. **Audit tab**: no main action; its only accent is the `text-brand` "Fix" link under
  each finding and improvement.
- **AI assistant**: while an Approve / Reject card is unanswered it owns the orange (`default`
  Approve); the composer's send button goes `ghost` for that time and is orange again once every
  card is answered (`hasPendingApproval` in `_components/chat/tool-parts.ts`).

## Why

The kit rule is one accent per view, the main action. Where a page has no main action in its
default state, the owner prefers no orange over a decorative one; where two actions compete, the
one that is a decision the user must make wins.

## How to apply

Future tabs follow the same reading: a decision card beats a composer, a pending Save beats
nothing, a link may carry brand when the page exists for that link.
