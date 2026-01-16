# Current State of NNH AI Studio

**Date**: 2026-01-16
**Branch**: `feature/overview-redesign`
**Health Score**: Production Ready

---

## Project Summary

NNH AI Studio - AI-powered Google Business Profile management SaaS.

**Tech Stack:**

- Next.js 14 (App Router)
- TypeScript (strict)
- Supabase (PostgreSQL + Auth)
- Drizzle ORM
- Inngest (background jobs)
- Gemini 2.0 Flash / Claude Haiku (AI)

---

## What's Working

### Core Features

- Google OAuth + Business Profile connection
- Review sync from Google (Inngest fan-out)
- AI chat with 50+ tools
- Context-aware specialists per tab
- Review reply generation + posting
- Post creation
- Business DNA system
- Knowledge base
- Profile auditing

### Dashboard Pages

- `/dashboard` - Location list
- `/dashboard/locations/[id]/overview` - Daily Brief
- `/dashboard/locations/[id]/reviews` - Review management
- `/dashboard/locations/[id]/posts` - Content
- `/dashboard/locations/[id]/insights` - Analytics
- `/dashboard/locations/[id]/profile` - Business info
- `/dashboard/locations/[id]/media` - Photos/videos
- `/dashboard/locations/[id]/settings` - Configuration

### AI Capabilities (50+ tools)

- Review analysis & replies
- Sentiment analysis
- Semantic search
- Post creation
- Profile auditing
- Competitor analysis
- Autonomous agent mode
- Memory & preferences

---

## API Capabilities (Google Business Profile)

### Supported

- Read/write reviews replies
- Delete review replies
- Upload photos/videos
- Create posts (Update, Offer, Event)
- Schedule posts (native - new 2025)
- Update business info (hours, phone, website, description)
- Food menus management
- Performance insights (views, calls, directions, clicks)

### Not Supported

- Delete customer reviews (Google only)
- Product posts (API limitation)
- Q&A (deprecated Nov 2025)

---

## Quick Commands

```bash
pnpm dev          # Start dev server (port 5050)
pnpm build        # Production build
pnpm test         # Run tests
pnpm lint         # ESLint
pnpm type-check   # TypeScript check
```

---

## File Structure

```
app/
├── (dashboard)/     # Protected routes
├── actions/         # Server Actions (155+)
├── api/             # API routes
└── data/            # Data Access Layer

lib/
├── ai/              # AI tools & prompts
├── db/              # Drizzle schema
├── inngest/         # Background jobs
└── supabase/        # Auth utilities

components/
├── ui/              # Shadcn components
├── dashboard/       # Dashboard components
└── agent/           # AI chat components
```

---

## Notes

- All mutations use Server Actions (no API routes)
- RLS enforced on all tables
- Inngest handles background sync
- AI chat adapts to current page context
