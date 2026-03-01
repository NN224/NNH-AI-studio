# Reviews Tab Design

> **Path:** `/dashboard/locations/[id]/reviews`
> **File map:** `.context/reviews-tab-files.md`

---

## Purpose

Central hub for managing customer reviews from Google Business Profile. Enables viewing, filtering, replying (manual or AI), and analyzing review patterns.

---

## Key Features

1. **Review List** - Infinite scroll with filters (rating, status, date)
2. **AI Reply Generation** - Generate, edit, approve AI-drafted replies
3. **Batch Operations** - Select multiple reviews for batch actions
4. **Auto-Reply Settings** - Configure automatic reply rules
5. **Rating Recovery** - Dashboard showing recovery metrics
6. **Pattern Analysis** - AI-detected topics and sentiment trends
7. **Review Link Generator** - QR code and link for collecting reviews

---

## Component Structure

```
reviews/page.tsx (Server Component)
├── Rating Recovery Hero
│   └── Rating stats, recovery metrics
├── Review Filters Bar
│   └── Rating, status, date filters
├── Review List (Infinite Scroll)
│   └── ReviewCardNew (per review)
│       ├── Review content
│       ├── Reply section
│       └── Action buttons (Reply, Select)
├── Selected Reviews Bar (batch mode)
├── AI Reply Dialog (modal)
├── Auto-Reply Settings Dialog
├── Get Review Link Dialog
└── Review Insights Sidebar
    ├── Sentiment Analysis Card
    ├── AI Insight Card
    └── Topics Card
```

---

## Data Flow

```
┌─────────────────┐     ┌──────────────────┐
│  Google BPM     │────►│  Inngest Sync    │
│  Reviews API    │     │  (background)    │
└─────────────────┘     └────────┬─────────┘
                                 │
                                 ▼
                        ┌────────────────┐
                        │   reviews      │
                        │   table        │
                        └────────┬───────┘
                                 │
        ┌────────────────────────┼────────────────────────┐
        │                        │                        │
        ▼                        ▼                        ▼
┌───────────────┐     ┌──────────────────┐     ┌─────────────────┐
│ page.tsx      │     │ review-patterns  │     │ AI Analysis     │
│ (fetch data)  │     │ (analysis)       │     │ (embeddings)    │
└───────────────┘     └──────────────────┘     └─────────────────┘
```

---

## Key Actions

| Action | File | Purpose |
|--------|------|---------|
| `postReply` | reviews.ts | Post reply to Google |
| `generateReviewReply` | ai-reply.ts | Generate AI reply |
| `triggerBatchReplyAction` | reviews.ts | Batch reply generation |
| `getReviewTopicsAction` | review-patterns.ts | Get detected topics |
| `updateAutoReplyPreferences` | auto-reply.ts | Update auto-reply rules |

---

## User Interactions

1. **View Reviews** - Scroll through paginated list
2. **Filter** - By rating (1-5), status (replied/unreplied), date range
3. **Reply to Review** - Click reply → AI generates draft → Edit → Approve → Posts to Google
4. **Batch Select** - Check multiple → Batch approve/reject
5. **Configure Auto-Reply** - Set rules per rating level
6. **View Insights** - See sentiment trends, common topics

---

## State Management

- **URL Params**: `?rating=5&status=unreplied&sort=newest`
- **Local State**: Selected reviews, dialog open states
- **Server State**: Reviews list, patterns, auto-reply settings

---

_See `.context/reviews-tab-files.md` for complete file list._
