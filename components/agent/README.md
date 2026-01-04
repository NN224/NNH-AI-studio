# AI Co-Pilot Sidebar - Context-Aware Agent

## Overview

The AI Co-Pilot Sidebar is a persistent, context-aware AI assistant that adapts to the current page the user is viewing. It provides intelligent suggestions and assistance based on the page context (Reviews, Rankings, Locations, Posts, etc.).

## Architecture

### Components

1. **`ai-sidebar.tsx`** - Main sidebar component with chat interface
2. **`ai-sidebar-toggle.tsx`** - Floating action button to toggle the sidebar
3. **`context-provider.tsx`** - Helper component to set page context
4. **`lib/store/agent-store.ts`** - Zustand store for global state management

### Backend

- **`app/api/chat/route.ts`** - Updated to handle `pageContext` and provide context-aware prompts

## Usage

### 1. Basic Integration (Already Done)

The sidebar is already integrated into the dashboard layout (`app/(dashboard)/layout-client.tsx`):

```tsx
import { AiSidebar } from "@/components/agent/ai-sidebar";
import { AiSidebarToggle } from "@/components/agent/ai-sidebar-toggle";

// In your layout
<AiSidebar />
<AiSidebarToggle />
```

### 2. Setting Page Context

Use the `ContextProvider` component in your page to set the context:

#### Example: Reviews Page

```tsx
"use client";

import { ContextProvider } from "@/components/agent/context-provider";

export default function ReviewsPage({ reviews }) {
  return (
    <ContextProvider
      context={{
        pageType: "reviews",
        data: {
          reviews: reviews.map(r => ({
            id: r.id,
            reviewerName: r.reviewerName,
            starRating: r.starRating,
            comment: r.comment,
            isReplied: r.isReplied,
            reviewDate: r.reviewDate,
          })),
        },
        suggestedActions: [
          "Reply to negative reviews",
          "Analyze sentiment trends",
          "Draft professional responses",
        ],
      }}
    >
      {/* Your page content */}
      <ReviewsList reviews={reviews} />
    </ContextProvider>
  );
}
```

#### Example: Rankings Page

```tsx
<ContextProvider
  context={{
    pageType: "rankings",
    data: {
      keywords: keywords.map(k => ({
        keyword: k.keyword,
        currentRank: k.currentRank,
        previousRank: k.previousRank,
        trend: k.trend,
      })),
      locationName: location.name,
    },
    suggestedActions: [
      "Analyze keyword performance",
      "Suggest optimization strategies",
      "Recommend new keywords",
    ],
  }}
>
  <RankingsTable keywords={keywords} />
</ContextProvider>
```

### 3. Programmatically Opening the Sidebar

```tsx
import { useAgentStore } from "@/lib/store/agent-store";

function MyComponent() {
  const { open, setContext } = useAgentStore();

  const handleOpenAI = () => {
    // Optionally update context before opening
    setContext({
      pageType: "reviews",
      data: { /* ... */ },
      suggestedActions: ["..."],
    });
    
    // Open the sidebar
    open();
  };

  return <button onClick={handleOpenAI}>Ask AI</button>;
}
```

## Page Types

The AI adapts its behavior based on the `pageType`:

| Page Type | AI Role | Focus Areas |
|-----------|---------|-------------|
| `reviews` | Customer Success Manager | Review replies, sentiment analysis, customer feedback |
| `rankings` | SEO Specialist | Keyword performance, optimization strategies, SEO improvements |
| `locations` | Business Profile Expert | Profile optimization, category selection, multi-location management |
| `posts` | Content Marketing Specialist | Post creation, engagement, content ideas |
| `general` | Business Manager | Overview, platform guidance, strategic advice |

## Context Data Types

```typescript
// Reviews Context
interface ReviewsContextData {
  reviews: Array<{
    id: string;
    reviewerName: string;
    starRating: number;
    comment: string | null;
    isReplied: boolean;
    reviewDate: Date;
  }>;
  filters?: {
    starRating?: number;
    isReplied?: boolean;
  };
}

// Rankings Context
interface RankingsContextData {
  keywords: Array<{
    keyword: string;
    currentRank: number | null;
    previousRank: number | null;
    trend: "up" | "down" | "stable" | "new";
  }>;
  locationName?: string;
}

// See lib/store/agent-store.ts for all types
```

## Design System

- **Background**: `#0B0B0F` (Darker than black)
- **Primary Orange**: `#FF8C00`
- **Secondary Orange**: `#FF6B00`
- **Card Background**: `#1A1A1F`
- **Border**: `#FF8C00/20` (20% opacity)

## Next Steps

To integrate the AI Co-Pilot into your pages:

1. Import `ContextProvider` from `@/components/agent/context-provider`
2. Wrap your page content with `ContextProvider`
3. Pass the appropriate `pageType`, `data`, and `suggestedActions`
4. The AI will automatically adapt to your page context!

## Example Implementation

See `app/(dashboard)/dashboard/reviews/page.tsx` for a complete example (to be implemented).

