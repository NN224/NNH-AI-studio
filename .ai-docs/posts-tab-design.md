# Posts Tab Design

> **Path:** `/dashboard/locations/[id]/posts`
> **File map:** `.context/posts-tab-files.md`

---

## Purpose

Create, manage, and publish posts to Google Business Profile. Supports AI-generated content, templates, scheduling, and media attachments.

---

## Key Features

1. **Post Gallery** - Grid/list view of all posts with status
2. **Create Post Modal** - Rich editor with AI generation
3. **Templates** - Save and reuse post templates
4. **AI Generation** - Generate content based on topic and tone
5. **Media Upload** - Attach images to posts
6. **Scheduling** - Schedule posts for future publishing
7. **Post Stats** - View engagement metrics

---

## Component Structure

```
posts/page.tsx (Server Component)
├── Posts Header
│   ├── Title + Location name
│   └── Create Post Button
├── Stats Cards Row
│   ├── Total Posts
│   ├── Live Posts
│   └── Scheduled Posts
├── Posts Client
│   ├── Filter Bar (status, date)
│   ├── Posts Grid/List
│   │   └── Post Card (per post)
│   │       ├── Image preview
│   │       ├── Content preview
│   │       ├── Status badge
│   │       └── Actions (edit, delete)
│   └── Pagination
└── Create Post Modal
    ├── Content Editor
    ├── AI Generate Button
    ├── Template Selector
    ├── Media Uploader
    ├── Topic Type Selector
    ├── Schedule Picker
    └── Preview Panel
```

---

## Data Flow

```
┌─────────────────┐
│  Create Post    │
│  Modal          │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌──────────────────┐
│  posts action   │────►│  Inngest         │
│  createPost     │     │  post-publisher  │
└─────────────────┘     └────────┬─────────┘
                                 │
                                 ▼
                        ┌────────────────┐
                        │  Google BPM    │
                        │  Posts API     │
                        └────────────────┘
```

---

## Key Actions

| Action | File | Purpose |
|--------|------|---------|
| `createPostAction` | posts.ts | Create new post |
| `deletePostAction` | posts.ts | Delete post |
| `generatePostContentAction` | posts.ts | AI generate content |
| `getTemplatesAction` | post-templates.ts | Get saved templates |
| `createTemplateAction` | post-templates.ts | Save as template |

---

## Post Types (TopicType)

| Type | Use Case | CTA Options |
|------|----------|-------------|
| `STANDARD` | Regular updates | Learn More, Book, Call |
| `EVENT` | Event announcements | Sign Up, Get Tickets |
| `OFFER` | Promotions | Get Offer, Order Online |
| `ALERT` | Urgent notices | Learn More |

---

## AI Integration

```typescript
// hooks/use-ai-post-generator.ts
const { generate, isGenerating } = useAIPostGenerator();

// Generate with Business DNA context
await generate({
  topic: "new menu item",
  tone: "excited",
  locationId,
});
```

---

## User Interactions

1. **View Posts** - Browse gallery with filters
2. **Create Post** - Open modal → Write/Generate → Preview → Publish/Schedule
3. **Use Template** - Select template → Customize → Publish
4. **Generate AI Content** - Enter topic → AI generates → Edit → Use
5. **Schedule** - Pick date/time → Post publishes automatically
6. **Delete** - Confirm → Removes from Google

---

_See `.context/posts-tab-files.md` for complete file list._
