# One look for the whole site: glass, light, everywhere

Date: 2026-10-24. Decided by: the owner. Extends `2026-10-24-glass-default-for-dashboard.md`
(which kept public pages, auth and onboarding on the old dark look).

## Decision

- Every route renders with `data-theme="glass" data-mode="light"` on `<html>`, set statically in
  `app/layout.tsx`: public pages, auth, onboarding and the dashboard. No dark outside and light
  inside.
- `?theme=paper` and `?theme=night` stay as owner previews. No dark mode for now.
- Order of work: the homepage first (the page that decides whether a visitor goes further; its
  hero was drawn for black and needs a real redesign, not a colour swap), then the other public
  pages, auth and onboarding, one brief per page group. The dashboard tab merge
  (`2026-10-24-dashboard-tabs-merge.md`) comes after this is finished everywhere.

## Why

A visitor who sees a dark site, signs in on a dark screen and lands in a white dashboard reads it
as two products. There are no users yet, so the switch costs nothing now.
