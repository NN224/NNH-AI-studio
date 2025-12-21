# 🎨 UI Components with shadcn/ui

## 🎯 **Setup shadcn/ui**

### **1. Initialize**

```bash
npx shadcn@latest init
```

Select:
- Style: Default
- Color: Zinc
- CSS variables: Yes

### **2. Add Components**

```bash
# Core components
npx shadcn@latest add button
npx shadcn@latest add card
npx shadcn@latest add input
npx shadcn@latest add label
npx shadcn@latest add dialog
npx shadcn@latest add dropdown-menu
npx shadcn@latest add select
npx shadcn@latest add toast
npx shadcn@latest add avatar
npx shadcn@latest add badge
npx shadcn@latest add table
```

---

## 🔥 **Common Patterns**

### **Pattern 1: Location Card**

```typescript
// components/locations/LocationCard.tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Star } from 'lucide-react';

interface LocationCardProps {
  name: string;
  rating: number;
  totalReviews: number;
  city: string;
}

export function LocationCard({
  name,
  rating,
  totalReviews,
  city,
}: LocationCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{name}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-2">
          <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
          <span className="font-semibold">{rating}</span>
          <span className="text-muted-foreground">({totalReviews} reviews)</span>
        </div>
        <p className="text-sm text-muted-foreground mt-2">{city}</p>
      </CardContent>
    </Card>
  );
}
```

### **Pattern 2: Review Item**

```typescript
// components/reviews/ReviewItem.tsx
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function ReviewItem({
  reviewerName,
  rating,
  comment,
  reviewTime,
  onReply,
}: {
  reviewerName: string;
  rating: number;
  comment: string | null;
  reviewTime: Date;
  onReply: () => void;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold">{reviewerName}</span>
            <Badge variant={rating >= 4 ? 'default' : 'destructive'}>
              {rating} ⭐
            </Badge>
          </div>
          {comment && <p className="text-sm">{comment}</p>}
          <p className="text-xs text-muted-foreground">
            {new Date(reviewTime).toLocaleDateString()}
          </p>
        </div>
        <Button onClick={onReply} size="sm">
          Reply
        </Button>
      </div>
    </Card>
  );
}
```

### **Pattern 3: AI Reply Dialog**

```typescript
// components/reviews/AIReplyDialog.tsx
'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

export function AIReplyDialog({
  open,
  onOpenChange,
  reviewId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reviewId: string;
}) {
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(false);

  const generateReply = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/reviews/ai-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewId }),
      });
      const data = await response.json();
      setReply(data.reply);
    } catch (error) {
      console.error('Failed to generate reply:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>AI Reply Generator</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Textarea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="Generated reply will appear here..."
            rows={6}
          />
          <Button onClick={generateReply} disabled={loading} className="w-full">
            {loading ? 'Generating...' : 'Generate AI Reply'}
          </Button>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button>Post Reply</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

---

## 🎨 **Tailwind Utilities**

```typescript
// lib/utils/cn.ts (already created!)
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Usage:
<div className={cn('text-base', isActive && 'font-bold')} />
```

---

## ✅ **Checklist**

```
□ shadcn/ui initialized
□ Core components installed
□ Using cn() utility
□ Components are client/server appropriate
□ Responsive design (mobile-first)
```

## 🎯 **Next:** `11-testing-validation.md`
