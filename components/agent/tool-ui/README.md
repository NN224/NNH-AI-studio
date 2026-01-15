# Tool UI Components - Freemium Implementation Guide

## 🎯 Overview

This directory contains reusable UI components for AI tools with built-in freemium logic.

## 📦 Components

### 1. `ToolGuard` - Universal Freemium Wrapper

A flexible wrapper component that handles freemium gates for any paid feature.

**Features:**

- ✅ Visual teasing (blur/overlay)
- ✅ Copy functionality (builds trust)
- ✅ Clear upgrade path
- ✅ Flexible action buttons
- ✅ Automatic upgrade modal

**Usage:**

```tsx
import { ToolGuard } from "@/components/agent/tool-ui/tool-guard";
import { useUserPlan } from "@/hooks/use-user-plan";

function MyFeature() {
  const { features } = useUserPlan();
  const canUseAI = features.ai;

  return (
    <ToolGuard
      hasAccess={canUseAI}
      featureName="AI Reply Auto-Post"
      featureDescription="Automatically post AI-generated replies to Google Business"
      blurContent={false}
      allowCopy={true}
      copyContent={replyText}
      actionButton={{
        label: "Approve & Post",
        onClick: handleApprove,
        icon: <CheckCircle2 className="size-4" />,
        isLoading: isPosting,
      }}
    >
      <div className="p-4 rounded-lg bg-zinc-900/50">
        <p>{replyText}</p>
      </div>
    </ToolGuard>
  );
}
```

**Props:**

| Prop              | Type                             | Required | Description                         |
| ----------------- | -------------------------------- | -------- | ----------------------------------- |
| `hasAccess`       | `boolean`                        | ✅       | Whether user has access (paid plan) |
| `featureName`     | `string`                         | ✅       | Feature name for upgrade modal      |
| `children`        | `ReactNode`                      | ✅       | Content to display                  |
| `actionButton`    | `ActionButtonConfig`             | ❌       | Main action button                  |
| `blurContent`     | `boolean`                        | ❌       | Blur content for free users         |
| `allowCopy`       | `boolean`                        | ❌       | Show copy button                    |
| `copyContent`     | `string`                         | ❌       | Text to copy                        |
| `lockedMessage`   | `string`                         | ❌       | Custom locked message               |
| `recommendedPlan` | `"starter" \| "pro" \| "agency"` | ❌       | Recommended upgrade plan            |

**Variants:**

```tsx
// 1. Blurred Content (for Posts)
<ToolGuard
  hasAccess={canUseAI}
  featureName="AI Post Publishing"
  blurContent={true}  // ← Content will be blurred
  actionButton={{
    label: "Publish Post",
    onClick: handlePublish,
  }}
>
  <PostContent />
</ToolGuard>

// 2. Readable Content with Locked Action (for Replies)
<ToolGuard
  hasAccess={canUseAI}
  featureName="Auto-Post Replies"
  blurContent={false}  // ← Content is readable
  allowCopy={true}     // ← Copy button visible
  copyContent={replyText}
  actionButton={{
    label: "Approve & Post",
    onClick: handleApprove,
  }}
>
  <ReplyText />
</ToolGuard>

// 3. Multiple Actions
<ToolGuard
  hasAccess={canUseAI}
  featureName="SEO Optimization"
  actionButton={{
    label: "Apply Changes",
    onClick: handleApply,
  }}
  additionalActions={
    <>
      <Button variant="outline" size="sm">
        Preview
      </Button>
    </>
  }
>
  <SEOPreview />
</ToolGuard>
```

---

### 2. `PreviewModal` - Before/After Comparison

A modal that shows users exactly what will change before asking for payment.
Creates "Desire" in AIDA model before "Action".

**Features:**

- ✅ Side-by-side comparison
- ✅ Visual distinction (current vs new)
- ✅ Upgrade gate for free users
- ✅ Direct execution for paid users

**Usage:**

```tsx
import { PreviewModal } from "@/components/agent/tool-ui/preview-modal";
import { useUserPlan } from "@/hooks/use-user-plan";

function ProfileEditor() {
  const [showPreview, setShowPreview] = useState(false);
  const { features } = useUserPlan();

  const handlePublish = async () => {
    await updateProfile(newData);
    setShowPreview(false);
  };

  return (
    <>
      <Button onClick={() => setShowPreview(true)}>Preview Changes</Button>

      <PreviewModal
        open={showPreview}
        onClose={() => setShowPreview(false)}
        type="profile"
        before={<CurrentProfile />}
        after={<UpdatedProfile />}
        featureName="AI Profile Optimization"
        featureDescription="Optimize your profile with AI-powered suggestions"
        hasAccess={features.ai}
        onConfirm={handlePublish}
        isConfirming={isUpdating}
      />
    </>
  );
}
```

**Props:**

| Prop           | Type                                         | Required | Description                   |
| -------------- | -------------------------------------------- | -------- | ----------------------------- |
| `open`         | `boolean`                                    | ✅       | Modal open state              |
| `onClose`      | `() => void`                                 | ✅       | Close callback                |
| `type`         | `"profile" \| "post" \| "reply" \| "custom"` | ✅       | Preview type                  |
| `before`       | `ReactNode`                                  | ✅       | Current state                 |
| `after`        | `ReactNode`                                  | ✅       | New state (AI changes)        |
| `featureName`  | `string`                                     | ✅       | Feature name                  |
| `hasAccess`    | `boolean`                                    | ✅       | User has access               |
| `onConfirm`    | `() => Promise<void>`                        | ❌       | Confirm callback (paid users) |
| `isConfirming` | `boolean`                                    | ❌       | Loading state                 |

**Types Available:**

```tsx
// 1. Profile Updates
<PreviewModal
  type="profile"
  before={<CurrentProfile />}
  after={<OptimizedProfile />}
  // ...
/>

// 2. Post Publishing
<PreviewModal
  type="post"
  before={<EmptyPost />}
  after={<AIGeneratedPost />}
  // ...
/>

// 3. Reply Suggestions
<PreviewModal
  type="reply"
  before={<Review />}
  after={<AIReply />}
  // ...
/>

// 4. Custom Changes
<PreviewModal
  type="custom"
  before={<div>Old SEO</div>}
  after={<div>New SEO</div>}
  // ...
/>
```

---

## 🎨 Design Patterns

### Pattern 1: Show Content, Lock Action

**Use Case:** Review replies, text content
**Goal:** Build trust by showing AI quality, monetize the automation

```tsx
<ToolGuard
  hasAccess={canUseAI}
  featureName="Auto-Post Replies"
  blurContent={false}        // ← Content visible
  allowCopy={true}           // ← Can copy (builds trust)
  actionButton={{ ... }}     // ← Action locked
>
  {content}
</ToolGuard>
```

**User Flow:**

1. ✅ User sees full AI reply
2. ✅ User can copy text
3. ❌ User cannot auto-post
4. 🔒 Upgrade modal appears

---

### Pattern 2: Blur Content, Lock Everything

**Use Case:** Posts with images, SEO optimizations
**Goal:** Create FOMO, prevent copying premium content

```tsx
<ToolGuard
  hasAccess={canUseAI}
  featureName="AI Post Generation"
  blurContent={true}         // ← Content blurred
  allowCopy={false}          // ← No copy button
  actionButton={{ ... }}
>
  {postContent}
</ToolGuard>
```

**User Flow:**

1. 🌫️ User sees blurred preview
2. 🔒 "Upgrade to unlock" overlay
3. ❌ No interaction possible
4. 🔒 Upgrade modal on click

---

### Pattern 3: Preview Before Payment

**Use Case:** Profile changes, SEO updates, bulk operations
**Goal:** Show exact outcome before asking for payment

```tsx
// Step 1: Generate preview
const handlePreview = async () => {
  const aiChanges = await generateChanges();
  setPreview(aiChanges);
  setShowPreview(true);
};

// Step 2: Show comparison modal
<PreviewModal
  type="profile"
  before={currentState}
  after={preview}
  hasAccess={canUseAI}
  onConfirm={applyChanges}
/>;
```

**User Flow:**

1. User clicks "Preview Changes"
2. See side-by-side comparison
3. Free user: Upgrade button
4. Paid user: "Confirm & Apply"

---

## 📊 Conversion Funnel

```
User Generates AI Content
    ↓
Sees Quality (Content visible/blurred)
    ↓
Tries to Execute
    ↓
🔒 BLOCKED → ToolGuard shows upgrade
    ↓
Sees Value Proposition
    ↓
Clicks "Upgrade to Starter"
    ↓
Redirects to /pricing?feature=...
    ↓
💳 Conversion!
```

---

## 🧪 Testing

### Free User Flow Checklist

- [ ] Can see content (blurred or full)
- [ ] Can copy text (if `allowCopy={true}`)
- [ ] Cannot execute action
- [ ] Sees lock icon on button
- [ ] Sees sparkle hint
- [ ] Modal appears on action click
- [ ] Modal shows preview content
- [ ] Modal redirects to /pricing

### Paid User Flow Checklist

- [ ] No blur on content
- [ ] All buttons enabled
- [ ] No lock icons
- [ ] Actions execute properly
- [ ] No upgrade modals
- [ ] PreviewModal confirms action

---

## 🎯 Best Practices

### ✅ DO:

1. **Show value before asking**
   - Let users see AI quality
   - Copy button builds trust

2. **Clear messaging**
   - Explain what's locked
   - Show what they'll get

3. **Consistent patterns**
   - Use same components everywhere
   - Predictable user experience

4. **Mobile-friendly**
   - Test on small screens
   - Touch-friendly buttons

### ❌ DON'T:

1. **Hide everything**
   - Users need to see value
   - Teasing > Hiding

2. **Fake urgency**
   - No countdown timers
   - No "Limited spots!"

3. **Confusing gates**
   - Be clear what requires payment
   - Don't surprise users

4. **Annoying prompts**
   - One modal per action
   - Respect "close" clicks

---

## 📝 Examples

### Example 1: SEO Optimization Tool

```tsx
import { ToolGuard, PreviewModal } from "@/components/agent/tool-ui";

function SEOOptimizer({ currentSEO, suggestedSEO }) {
  const [showPreview, setShowPreview] = useState(false);
  const { features } = useUserPlan();

  return (
    <>
      <ToolGuard
        hasAccess={features.ai}
        featureName="AI SEO Optimization"
        actionButton={{
          label: "Preview Changes",
          onClick: () => setShowPreview(true),
        }}
      >
        <SEOSuggestions data={suggestedSEO} />
      </ToolGuard>

      <PreviewModal
        type="custom"
        open={showPreview}
        onClose={() => setShowPreview(false)}
        before={<SEOCard data={currentSEO} />}
        after={<SEOCard data={suggestedSEO} />}
        featureName="SEO Optimization"
        hasAccess={features.ai}
        onConfirm={handleApply}
      />
    </>
  );
}
```

### Example 2: Bulk Review Replies

```tsx
function BulkReplyTool({ drafts }) {
  const { features } = useUserPlan();

  return (
    <ToolGuard
      hasAccess={features.ai}
      featureName="Batch Approve Replies"
      recommendedPlan="pro"
      actionButton={{
        label: `Approve All (${drafts.length})`,
        onClick: handleBatchApprove,
        icon: <CheckCircle2 className="size-4" />,
      }}
    >
      <div className="space-y-2">
        {drafts.map((draft) => (
          <DraftPreview key={draft.id} {...draft} />
        ))}
      </div>
    </ToolGuard>
  );
}
```

---

## 🚀 Quick Reference

### Import Statements

```tsx
import { ToolGuard } from "@/components/agent/tool-ui/tool-guard";
import { PreviewModal } from "@/components/agent/tool-ui/preview-modal";
import { UpgradeModal } from "@/components/shared/upgrade-modal";
import { useUserPlan } from "@/hooks/use-user-plan";
```

### Check User Plan

```tsx
const { features, planId, canUseAI } = useUserPlan();

// features.ai → boolean
// planId → "free" | "starter" | "pro" | "agency"
// canUseAI → boolean (shortcut for features.ai)
```

### Common Patterns

```tsx
// Pattern: Readable content, locked action
<ToolGuard hasAccess={canUseAI} featureName="..." blurContent={false} allowCopy={true}>

// Pattern: Blurred content
<ToolGuard hasAccess={canUseAI} featureName="..." blurContent={true}>

// Pattern: Preview modal
<PreviewModal type="post" before={...} after={...} hasAccess={canUseAI}>
```

---

**Need help?** Check existing implementations in:

- `reply-approval-card.tsx`
- `post-preview-card.tsx`
- `DailyBrief.tsx`
