# Components Guide

> **UI component library and patterns** for NNH AI Studio.

---

## Component Hierarchy

```
components/
├── ui/                      # Shadcn/ui primitives (don't modify)
│   ├── button.tsx
│   ├── card.tsx
│   ├── dialog.tsx
│   └── ...
│
├── shared/                  # Reusable across features
│   ├── loading-spinner.tsx
│   ├── empty-state.tsx
│   ├── error-boundary.tsx
│   └── ...
│
├── dashboard/               # Dashboard-specific
│   ├── overview/           # Overview tab components
│   │   ├── index.ts        # Barrel exports
│   │   ├── StatsOverview.tsx
│   │   ├── DailyBriefCard.tsx
│   │   ├── ActionItems.tsx
│   │   └── skeletons.tsx
│   ├── reviews/            # Reviews tab
│   ├── posts/              # Posts tab
│   └── settings/           # Settings tab
│
├── landing/                 # Marketing pages
├── auth/                    # Auth pages
└── layout/                  # Layout components
```

---

## Shadcn/ui Components (ui/)

These are from [shadcn/ui](https://ui.shadcn.com/). **Don't modify directly**.

### Available Components

| Component    | Import                          | Usage              |
| ------------ | ------------------------------- | ------------------ |
| Button       | `@/components/ui/button`        | Actions, CTAs      |
| Card         | `@/components/ui/card`          | Content containers |
| Dialog       | `@/components/ui/dialog`        | Modals             |
| DropdownMenu | `@/components/ui/dropdown-menu` | Menus              |
| Form         | `@/components/ui/form`          | RHF integration    |
| Input        | `@/components/ui/input`         | Text input         |
| Label        | `@/components/ui/label`         | Form labels        |
| Select       | `@/components/ui/select`        | Dropdowns          |
| Skeleton     | `@/components/ui/skeleton`      | Loading states     |
| Tabs         | `@/components/ui/tabs`          | Tab navigation     |
| Textarea     | `@/components/ui/textarea`      | Multi-line input   |
| Toast        | `sonner`                        | Notifications      |
| Tooltip      | `@/components/ui/tooltip`       | Hover info         |

### Button Variants

```tsx
// Primary action
<Button>Save</Button>

// Secondary action
<Button variant="secondary">Cancel</Button>

// Destructive action
<Button variant="destructive">Delete</Button>

// Ghost (minimal)
<Button variant="ghost">Options</Button>

// Link style
<Button variant="link">Learn more</Button>

// Outline
<Button variant="outline">Export</Button>

// With icon
<Button>
  <Plus className="mr-2 h-4 w-4" />
  Add Review
</Button>

// Icon only
<Button variant="ghost" size="icon">
  <Settings className="h-4 w-4" />
</Button>

// Loading state
<Button disabled>
  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
  Saving...
</Button>
```

### Card Pattern

```tsx
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

<Card>
  <CardHeader>
    <CardTitle>Review Summary</CardTitle>
    <CardDescription>Last 24 hours</CardDescription>
  </CardHeader>
  <CardContent>
    <p>Content here...</p>
  </CardContent>
  <CardFooter>
    <Button>View All</Button>
  </CardFooter>
</Card>;
```

---

## Shared Components (shared/)

### EmptyState

```tsx
// components/shared/empty-state.tsx
interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      {icon && <div className="mb-4 text-muted-foreground">{icon}</div>}
      <h3 className="text-lg font-medium">{title}</h3>
      {description && (
        <p className="mt-2 text-sm text-muted-foreground">{description}</p>
      )}
      {action && (
        <Button onClick={action.onClick} className="mt-4">
          {action.label}
        </Button>
      )}
    </div>
  );
}

// Usage
<EmptyState
  icon={<Inbox className="h-12 w-12" />}
  title={t("reviews.empty")}
  description={t("reviews.empty_description")}
  action={{
    label: t("reviews.sync_now"),
    onClick: handleSync,
  }}
/>;
```

### LoadingSpinner

```tsx
// components/shared/loading-spinner.tsx
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = {
  sm: "h-4 w-4",
  md: "h-6 w-6",
  lg: "h-8 w-8",
};

export function LoadingSpinner({
  size = "md",
  className,
}: LoadingSpinnerProps) {
  return <Loader2 className={cn("animate-spin", sizes[size], className)} />;
}
```

### ErrorBoundary

```tsx
// components/shared/error-boundary.tsx
"use client";

import { Component, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="flex flex-col items-center justify-center py-12">
            <h2 className="text-lg font-medium">Something went wrong</h2>
            <Button
              onClick={() => this.setState({ hasError: false })}
              className="mt-4"
            >
              Try again
            </Button>
          </div>
        )
      );
    }

    return this.props.children;
  }
}
```

---

## Dashboard Components (dashboard/)

### Overview Components

#### StatsOverview

```tsx
// components/dashboard/overview/StatsOverview.tsx
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Star, MessageSquare, TrendingUp, AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";

interface StatsOverviewProps {
  stats: {
    newReviews: number;
    pendingReplies: number;
    averageRating: number;
    urgentCount: number;
  };
}

export function StatsOverview({ stats }: StatsOverviewProps) {
  const t = useTranslations("overview.stats");

  const cards = [
    {
      label: t("new_reviews"),
      value: stats.newReviews,
      icon: Star,
      color: "text-yellow-500",
    },
    {
      label: t("pending_replies"),
      value: stats.pendingReplies,
      icon: MessageSquare,
      color: "text-blue-500",
    },
    {
      label: t("average_rating"),
      value: stats.averageRating.toFixed(1),
      icon: TrendingUp,
      color: "text-green-500",
    },
    {
      label: t("urgent"),
      value: stats.urgentCount,
      icon: AlertTriangle,
      color: "text-red-500",
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.label}>
          <CardContent className="flex items-center gap-4 p-6">
            <card.icon className={cn("h-8 w-8", card.color)} />
            <div>
              <p className="text-2xl font-bold">{card.value}</p>
              <p className="text-sm text-muted-foreground">{card.label}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
```

#### ActionItems (with Optimistic UI)

```tsx
// components/dashboard/overview/ActionItems.tsx
"use client";

import { useState, useCallback, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { approveReviewAction } from "@/app/actions/reviews";

interface ActionItemsProps {
  drafts: ReviewDraft[];
  onRefresh?: () => void;
}

export function ActionItems({ drafts, onRefresh }: ActionItemsProps) {
  const t = useTranslations("overview.actions");
  const [isPending, startTransition] = useTransition();
  const [optimisticIds, setOptimisticIds] = useState<Set<string>>(new Set());

  const handleApprove = useCallback(
    async (draftId: string) => {
      // Optimistic update
      setOptimisticIds((prev) => new Set([...prev, draftId]));

      startTransition(async () => {
        const result = await approveReviewAction({ draftId });

        if (!result.success) {
          // Rollback
          setOptimisticIds((prev) => {
            const next = new Set(prev);
            next.delete(draftId);
            return next;
          });
          toast.error(result.error);
        } else {
          toast.success(t("approved"));
          onRefresh?.();
        }
      });
    },
    [onRefresh, t],
  );

  const visibleDrafts = drafts.filter((d) => !optimisticIds.has(d.id));

  if (visibleDrafts.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          {t("no_pending")}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {visibleDrafts.map((draft) => (
          <DraftItem
            key={draft.id}
            draft={draft}
            onApprove={() => handleApprove(draft.id)}
            isLoading={isPending}
          />
        ))}
      </CardContent>
    </Card>
  );
}
```

### Skeleton Components

```tsx
// components/dashboard/overview/skeletons.tsx
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export function StatsOverviewSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i}>
          <CardContent className="flex items-center gap-4 p-6">
            <Skeleton className="h-8 w-8 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-16" />
              <Skeleton className="h-4 w-24" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function ActionItemsSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-6 w-32" />
      </CardHeader>
      <CardContent className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-start gap-4">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
            <Skeleton className="h-9 w-20" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function OverviewSkeleton() {
  return (
    <div className="space-y-6">
      <StatsOverviewSkeleton />
      <ActionItemsSkeleton />
    </div>
  );
}
```

---

## Form Components

### ReplyForm (React Hook Form + Zod)

```tsx
// components/reviews/reply-form.tsx
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { updateReplyAction } from "@/app/actions/reviews";

const replySchema = z.object({
  reply: z.string().min(10).max(5000),
});

type ReplyFormData = z.infer<typeof replySchema>;

interface ReplyFormProps {
  reviewId: string;
  initialReply?: string;
  onSuccess?: () => void;
}

export function ReplyForm({
  reviewId,
  initialReply,
  onSuccess,
}: ReplyFormProps) {
  const t = useTranslations("reviews");

  const form = useForm<ReplyFormData>({
    resolver: zodResolver(replySchema),
    defaultValues: { reply: initialReply ?? "" },
  });

  const onSubmit = async (data: ReplyFormData) => {
    const result = await updateReplyAction({ reviewId, ...data });

    if (result.success) {
      toast.success(t("reply_saved"));
      onSuccess?.();
    } else if (result.fieldErrors) {
      Object.entries(result.fieldErrors).forEach(([field, errors]) => {
        form.setError(field as keyof ReplyFormData, { message: errors[0] });
      });
    } else {
      toast.error(result.error);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="reply"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("your_reply")}</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  placeholder={t("reply_placeholder")}
                  rows={4}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? t("saving") : t("save_reply")}
        </Button>
      </form>
    </Form>
  );
}
```

---

## Modal/Dialog Pattern

```tsx
// components/reviews/approve-dialog.tsx
"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";

interface ApproveDialogProps {
  draft: ReviewDraft;
  onConfirm: () => void;
  isLoading?: boolean;
}

export function ApproveDialog({
  draft,
  onConfirm,
  isLoading,
}: ApproveDialogProps) {
  const t = useTranslations("reviews.approve_dialog");

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button>{t("approve")}</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("title")}</AlertDialogTitle>
          <AlertDialogDescription>{t("description")}</AlertDialogDescription>
        </AlertDialogHeader>

        <div className="my-4 rounded-md bg-muted p-4">
          <p className="text-sm">{draft.draftReply}</p>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} disabled={isLoading}>
            {isLoading ? t("approving") : t("confirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
```

---

## Styling Conventions

### Tailwind Classes

```tsx
// Colors (use semantic tokens)
className = "text-foreground"; // Primary text
className = "text-muted-foreground"; // Secondary text
className = "bg-background"; // Main background
className = "bg-muted"; // Secondary background
className = "bg-primary text-primary-foreground"; // Brand colors
className = "bg-destructive text-destructive-foreground"; // Error

// Spacing (use Tailwind scale)
className = "p-4"; // 16px padding
className = "mt-6"; // 24px margin-top
className = "gap-4"; // 16px gap

// Responsive
className = "grid md:grid-cols-2 lg:grid-cols-4";
className = "flex flex-col sm:flex-row";
className = "hidden md:block";

// Dark mode (automatic with design tokens)
className = "bg-white dark:bg-gray-900"; // ❌ Avoid
className = "bg-background"; // ✅ Use tokens
```

### cn() Helper

```tsx
import { cn } from "@/lib/utils";

// Conditional classes
<div
  className={cn(
    "base-classes",
    isActive && "active-classes",
    variant === "primary" && "primary-classes",
    className, // Allow override
  )}
/>;
```

---

## Icons (Lucide)

```tsx
import {
  Star,
  MessageSquare,
  Settings,
  ChevronRight,
  Loader2,
  Plus,
  Trash2,
  Check,
  X,
} from "lucide-react";

// Usage
<Star className="h-4 w-4" />
<Star className="h-4 w-4 text-yellow-500" />
<Star className="h-4 w-4 fill-yellow-500 text-yellow-500" />

// Loading spinner
<Loader2 className="h-4 w-4 animate-spin" />
```

---

## Component Checklist

When creating a new component:

- [ ] Use TypeScript with proper Props interface
- [ ] Add JSDoc description
- [ ] Use named export (not default)
- [ ] Use translations for all user-facing text
- [ ] Handle loading states
- [ ] Handle empty states
- [ ] Handle error states
- [ ] Use semantic Tailwind tokens
- [ ] Test with RTL (Arabic) layout
- [ ] Add to barrel export (index.ts)

---

_See [PATTERNS.md](./PATTERNS.md) for more code examples._
