# AI Agent - Context-Aware Assistant

## Overview

The AI Agent is a context-aware AI assistant integrated into the application. It adapts to the current page context and provides intelligent assistance based on the tab the user is viewing.

## Architecture

### Components

1. **`agent-interface.tsx`** - Main chat interface component with streaming support
2. **`approval-dialog.tsx`** - Dialog for approving AI-suggested actions
3. **`chat-loading.tsx`** - Loading indicator for AI responses
4. **`empty-chat-state.tsx`** - Empty state with quick actions and stats
5. **`context-provider.tsx`** - Helper component to set page context
6. **`tool-ui/`** - UI components for tool invocations

### Backend

- **`app/api/chat/route.ts`** - Handles chat requests with tab-specific context injection

## Usage

### Integration in Location Detail Layout

The AI Agent is integrated as a collapsible right sidebar in the location detail layout (`app/(dashboard)/dashboard/locations/[id]/layout.tsx`):

```tsx
import { AgentInterface } from "@/components/agent/agent-interface";

// In your layout
{isAgentOpen && (
  <aside className="w-[400px] border-l bg-background">
    <AgentInterface locationId={locationId} activeTab={activeTab} />
  </aside>
)}
```

### Props

| Prop | Type | Description |
|------|------|-------------|
| `locationId` | `string?` | The current location ID for context |
| `chatId` | `string?` | Existing chat ID to resume |
| `activeTab` | `string?` | Current tab name for context injection |
| `className` | `string?` | Additional CSS classes |

## Tab-Specific Context

The AI adapts its behavior based on the `activeTab`:

| Tab | AI Focus |
|-----|----------|
| `reviews` | Reputation management, sentiment analysis, drafting replies |
| `posts` | Content creation, social media strategy, captions |
| `hours` | Business hours optimization, holiday hours |
| `brand-dna` | Brand voice, tone, identity attributes |
| `overview` | High-level metrics, strategic insights |
| `media` | Photo quality, visual consistency |
| `profile` | Business profile optimization |
| `attributes` | Business attributes management |

## Context Provider (Legacy)

For pages that need additional context data:

```tsx
import { ContextProvider } from "@/components/agent/context-provider";

<ContextProvider
  context={{
    pageType: "reviews",
    data: { reviews },
    suggestedActions: ["Reply to reviews"],
  }}
>
  {children}
</ContextProvider>
```

