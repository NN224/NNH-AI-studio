# Media Tab Design

> **Path:** `/dashboard/locations/[id]/media`
> **File map:** `.context/media-tab-files.md`

---

## Purpose

Manage photos and videos for Google Business Profile. Upload, organize, and sync media with categories (logo, cover, additional photos).

---

## Key Features

1. **Media Gallery** - Grid view with infinite scroll
2. **Category Filters** - Filter by LOGO, COVER, ADDITIONAL, etc.
3. **Single Upload** - Drag & drop with preview
4. **Bulk Upload** - Upload up to 50 files at once
5. **Lightbox View** - Full-size image preview
6. **Google Sync** - Auto-sync with GBP media

---

## Component Structure

```
media/page.tsx (Server Component)
├── Media Header
│   ├── Title
│   ├── Upload Button
│   └── Bulk Upload Button
├── Media Client
│   ├── Category Filter Tabs
│   │   ├── All
│   │   ├── Logo
│   │   ├── Cover
│   │   ├── Additional
│   │   └── Videos
│   ├── Media Grid (infinite scroll)
│   │   └── Media Card (per item)
│   │       ├── Thumbnail
│   │       ├── Category Badge
│   │       └── Actions (view, delete)
│   └── Lightbox (modal)
├── Media Uploader (modal)
│   ├── Dropzone
│   ├── Preview
│   ├── Category Selector
│   └── Upload Progress
└── Bulk Media Uploader (modal)
    ├── Multi-file Dropzone
    ├── File List with Progress
    └── Batch Actions
```

---

## Media Categories

| Category | Purpose | Dimensions |
|----------|---------|------------|
| `LOGO` | Business logo | 250x250 min |
| `COVER` | Cover photo | 1080x608 recommended |
| `ADDITIONAL` | Gallery photos | 720x720 min |
| `INTERIOR` | Inside photos | 720x720 min |
| `EXTERIOR` | Outside photos | 720x720 min |
| `PRODUCT` | Product photos | 720x720 min |
| `VIDEO` | Video content | 720p+ |

---

## Data Flow

```
┌─────────────────┐     ┌──────────────────┐
│  Upload Modal   │────►│  Supabase        │
│                 │     │  Storage         │
└─────────────────┘     └────────┬─────────┘
                                 │
                                 ▼
                        ┌────────────────┐
                        │  uploadMedia   │
                        │  ToGoogle      │
                        └────────┬───────┘
                                 │
         ┌───────────────────────┼───────────────────────┐
         │                       │                       │
         ▼                       ▼                       ▼
┌────────────────┐     ┌────────────────┐     ┌────────────────┐
│  media table   │     │  Google BPM    │     │  Inngest       │
│  (local ref)   │     │  Media API     │     │  sync-media    │
└────────────────┘     └────────────────┘     └────────────────┘
```

---

## Key Actions

| Action | File | Purpose |
|--------|------|---------|
| `uploadMediaToGoogleAction` | media.ts | Upload to Google |
| `getMediaAction` | media.ts | Get paginated media |
| `deleteMediaAction` | media.ts | Delete media |

---

## Validation Rules

```typescript
// lib/validations/media.ts
export const MEDIA_REQUIREMENTS = {
  photo: {
    maxSize: 5 * 1024 * 1024, // 5MB
    minWidth: 720,
    minHeight: 720,
    formats: ["image/jpeg", "image/png", "image/webp"],
  },
  video: {
    maxSize: 75 * 1024 * 1024, // 75MB
    maxDuration: 30, // seconds
    formats: ["video/mp4"],
  },
  logo: {
    minWidth: 250,
    minHeight: 250,
    aspectRatio: 1, // Square
  },
  cover: {
    recommendedWidth: 1080,
    recommendedHeight: 608,
    aspectRatio: 16 / 9,
  },
};
```

---

## User Interactions

1. **Browse Media** - Scroll gallery, filter by category
2. **View Full Size** - Click → Lightbox opens
3. **Upload Single** - Click upload → Select file → Choose category → Upload
4. **Bulk Upload** - Click bulk → Select multiple → Progress tracking
5. **Delete** - Click delete → Confirm → Removes from Google

---

## Storage Architecture

```
┌─────────────────┐
│  User Upload    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌─────────────────┐
│  Supabase       │────►│  Google BPM     │
│  Storage        │     │  Media API      │
│  (backup)       │     │  (primary)      │
└─────────────────┘     └─────────────────┘
         │                       │
         │                       │
         ▼                       ▼
┌─────────────────────────────────────────┐
│              media table                │
│  supabaseUrl | googleUrl | googleId     │
└─────────────────────────────────────────┘
```

---

_See `.context/media-tab-files.md` for complete file list._
