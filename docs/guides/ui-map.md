# UI map: which folder draws which page

Rule: `docs/decisions/2026-10-23-component-organization.md`. To redesign a page, edit its
folder; to change something on every page, edit the shared layer.

## Shared layer (changes every page)

| What                                                                                       | Where                     |
| ------------------------------------------------------------------------------------------ | ------------------------- |
| Colours, fonts, sizes, corners, shadows                                                    | `styles/tokens/`          |
| Global styles (animations, effects)                                                        | `styles/*.css`            |
| Base building blocks (Button, Card, Input, Select, Table, EmptyState, FaqList, dialogs)    | `components/ui/`          |
| Dashboard shell (top header, search, notifications, mobile menu)                           | `components/layout/`      |
| Public site header, footer, pricing cards, FAQ, CTA                                        | `components/marketing/`   |
| Sign-in and sign-up forms                                                                  | `components/auth/`        |
| Chat widget on public pages                                                                | `components/chat-widget/` |
| Pieces used by several location pages (review link panel, media uploader, empty locations) | `components/locations/`   |

## Public pages

| Page                                                                    | Folder                                                                                       |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Home `/`                                                                | `app/page.tsx`, sections in `components/marketing/home/` and `components/marketing/hero-v2/` |
| Pricing                                                                 | `app/pricing/` (+ `_components/pricing-content/`)                                            |
| Compare, alternatives, features, about, contact, privacy, terms, status | `app/<page>/`                                                                                |
| Free tools                                                              | `app/tools/<tool>/` (+ `_components/`)                                                       |
| Blog, changelog                                                         | `app/blog/`, `app/changelog/`, pieces in `components/blog/`, `components/changelog/`         |
| Login, signup, password pages                                           | `app/login/`, `app/signup/`, `app/forgot-password/`, `app/reset-password/`                   |
| Onboarding                                                              | `app/onboarding/` (+ `_components/`)                                                         |

## Dashboard

| Page                                                                                                              | Folder                                                                                                        |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Locations list                                                                                                    | `app/(dashboard)/dashboard/locations/` (+ `_components/`)                                                     |
| Location header and tab bar                                                                                       | `app/(dashboard)/dashboard/locations/[id]/_components/`                                                       |
| Each location tab (overview, reviews, posts, profile, performance = insights, assistant, settings)                | `app/(dashboard)/dashboard/locations/[id]/<tab>/` (+ `_components/`)                                          |
| Profile tab sections: attributes, photos, audit side column (old `/attributes`, `/media`, `/audit` only redirect) | `app/(dashboard)/dashboard/locations/[id]/profile/_components/{attributes,media}/` and `profile/_components/` |
| Reviews reply tools (AI reply, templates, auto-reply, review link)                                                | `.../[id]/reviews/_components/reply-flow/`                                                                    |
| Account settings                                                                                                  | `app/(dashboard)/dashboard/settings/` (+ `_components/`)                                                      |
| Owner admin pages                                                                                                 | `app/(dashboard)/dashboard/owner/` (+ `_components/` per page)                                                |
| Semantic search (owner)                                                                                           | `app/(dashboard)/dashboard/semantic-search/`                                                                  |
