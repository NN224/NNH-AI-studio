# Cursor Prompts — Reviews Dashboard Fixes

## NNH AI Studio | The DXB Night Club

### 19 Feb 2026

---

## PROMPT 1: Rating Distribution يعرض أرقام المراجعات المحملة فقط وليس الكل

````
FIX: Rating Distribution in RatingRecoveryHero shows only loaded reviews count, not total.

PROBLEM:
In `components/reviews/rating-recovery-hero.tsx`, the `ratingDistribution` prop is calculated
from `reviews` array in the page component (line ~370 in page.tsx):

```tsx
const ratingDistribution = useMemo(() => {
  return reviews.reduce((acc, r) => {
    acc[r.starRating as 1 | 2 | 3 | 4 | 5]++;
    return acc;
  }, { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });
}, [reviews]);
````

This only counts reviews loaded in the infinite scroll (first 20), NOT all 424 reviews.
The user sees distribution numbers like 7+1+4+1+7 = 20, but total says 424.

FIX:
Create a new server action `getRatingDistributionAction` in `app/actions/review-patterns.ts`
that queries the database directly:

```tsx
const getRatingDistributionSchema = z.object({
  locationId: z.string().uuid(),
});

export const getRatingDistributionAction = createSafeAction(
  getRatingDistributionSchema,
  async (input, ctx) => {
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) throw new Error("Access denied");

    const results = await db
      .select({
        starRating: reviews.starRating,
        count: count(),
      })
      .from(reviews)
      .where(eq(reviews.locationId, input.locationId))
      .groupBy(reviews.starRating);

    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    results.forEach((r) => {
      if (r.starRating >= 1 && r.starRating <= 5) {
        distribution[r.starRating as 1 | 2 | 3 | 4 | 5] = Number(r.count);
      }
    });

    return distribution;
  },
);
```

Then in `page.tsx`:

1. Add state: `const [ratingDistribution, setRatingDistribution] = useState<...>(null);`
2. Add useEffect to call `getRatingDistributionAction({ locationId })`
3. Remove the useMemo that calculates from `reviews` array
4. Pass the server-fetched distribution to `<RatingRecoveryHero>`

FILES TO EDIT:

- app/actions/review-patterns.ts (add new action)
- app/(dashboard)/dashboard/locations/[id]/reviews/page.tsx (use new action, remove local calculation)

```

---

## PROMPT 2: تناقض "Food Quality" (hurting) vs "Food" (helping) — توحيد الفئات

```

FIX: Duplicate/conflicting topic names in What's Hurting vs What's Helping sidebar.

PROBLEM:
In `components/reviews/review-insights-sidebar.tsx` and the pattern analysis system,
topics like "Food Quality" appear in hurting (negative) while "Food" appears in helping (positive).
These are semantically the same category but shown as different items, confusing the user.

The root cause is in `lib/ai/review-analysis/pattern-detector.ts` — topics are stored as-is
from AI analysis without normalization. "food_quality" and "food" are stored as separate patterns.

FIX — Two-part solution:

PART A: Add topic normalization in `lib/ai/review-analysis/pattern-detector.ts`

Add a topic alias map BEFORE the `upsertPattern` function:

```tsx
const TOPIC_ALIASES: Record<string, string> = {
  food: "food_quality",
  great_food: "food_quality",
  taste: "food_quality",
  cold_food: "food_quality",
  stale_food: "food_quality",
  fresh_ingredients: "food_quality",
  service: "service_quality",
  fast_service: "service_quality",
  slow_service: "service_quality",
  friendly_staff: "staff_attitude",
  rude_staff: "staff_attitude",
  staff_attitude: "staff_attitude",
  atmosphere: "ambiance",
  nice_ambiance: "ambiance",
  noise_level: "noise_level",
  clean_environment: "cleanliness",
  dirty_tables: "cleanliness",
  dirty_bathroom: "cleanliness",
  overpriced: "pricing",
  high_prices: "pricing",
  good_value: "pricing",
};

function normalizeTopic(topic: string): string {
  const normalized = topic.toLowerCase().replace(/\s+/g, "_");
  return TOPIC_ALIASES[normalized] || normalized;
}
```

Then in `upsertPattern()`, normalize the topic before querying/inserting:

```tsx
const normalizedTopic = normalizeTopic(topic);
```

Use `normalizedTopic` instead of `topic` in the `where` clause and `insert`.

PART B: Update display names in `app/actions/review-patterns.ts`

Update `formatTopicName` to use better display names:

```tsx
const TOPIC_DISPLAY_NAMES: Record<string, string> = {
  food_quality: "Food Quality",
  service_quality: "Service Quality",
  staff_attitude: "Staff Attitude",
  ambiance: "Ambiance",
  noise_level: "Noise Level",
  cleanliness: "Cleanliness",
  pricing: "Pricing & Value",
  reservation_problems: "Reservations",
};

function formatTopicName(topic: string): string {
  const normalized = topic.toLowerCase().replace(/\s+/g, "_");
  return (
    TOPIC_DISPLAY_NAMES[normalized] ||
    topic
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ")
  );
}
```

FILES TO EDIT:

- lib/ai/review-analysis/pattern-detector.ts (add normalization)
- app/actions/review-patterns.ts (update display names)

```

---

## PROMPT 3: أطوال البارات في Hurting/Helping Sidebar لا تتناسب مع الأرقام

```

FIX: Bar widths in ReviewInsightsSidebar are not proportional to actual counts.

PROBLEM:
In `components/reviews/review-insights-sidebar.tsx`, topics are displayed as text with counts
but there are NO progress bars at all — just text labels. The user cannot visually compare
the severity of different issues.

Meanwhile in `components/reviews/topics-card.tsx` (the insights grid), bars ARE proportional
using `maxCount`:

```tsx
const maxCount = Math.max(...topics.map(t => t.count), 1);
// ...
style={{ width: `${(topic.count / maxCount) * 100}%` }}
```

FIX:
Add proportional bars to `ReviewInsightsSidebar` for both hurting and helping sections.

In `components/reviews/review-insights-sidebar.tsx`, update each topic item to include a bar:

Replace the topic rendering inside both sections with:

```tsx
{
  topics.map((topic, i) => {
    const maxCount = Math.max(...topics.map((t) => t.count), 1);
    const barWidth = (topic.count / maxCount) * 100;

    return (
      <div key={i} className="space-y-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-zinc-400 text-xs">{topic.emoji}</span>
            <span className="text-zinc-300 text-xs">{topic.name}</span>
          </div>
          <span
            className={cn(
              "text-[10px] font-medium",
              topic.sentiment === "negative"
                ? "text-red-400"
                : "text-emerald-400",
            )}
          >
            {t("n_mentions", { count: topic.count })}
          </span>
        </div>
        <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-500",
              topic.sentiment === "negative"
                ? "bg-red-500/70"
                : "bg-emerald-500/70",
            )}
            style={{ width: `${barWidth}%` }}
          />
        </div>
      </div>
    );
  });
}
```

IMPORTANT: Calculate `maxCount` OUTSIDE the map, once per section, not inside each iteration.
Move it above the map:

```tsx
const maxHurtingCount = Math.max(...hurtingTopics.map((t) => t.count), 1);
```

FILES TO EDIT:

- components/reviews/review-insights-sidebar.tsx

```

---

## PROMPT 4: "Needs Attention" بروز بصري ضعيف في Pattern Analysis

```

FIX: "Needs Attention" count in RatingRecoveryHero has very low visual prominence.

PROBLEM:
In `components/reviews/rating-recovery-hero.tsx`, the "Needs Attention" indicator with
`unaddressedComplaints` count is buried at the bottom of the Pattern Analysis section
as a small text element. It should be the MOST prominent element since it requires action.

CURRENT (weak):

```tsx
{
  patternSummary.unaddressedComplaints > 0 && (
    <div className="flex items-center justify-between pt-2 border-t border-white/10">
      <span className="text-amber-400 text-xs flex items-center gap-1">
        <AlertTriangle className="w-3 h-3" />
        {tInsights("needs_attention")}
      </span>
      <span className="text-amber-400 text-xs font-bold">
        {patternSummary.unaddressedComplaints}
      </span>
    </div>
  );
}
```

FIX:
Replace with a more prominent badge-style alert:

```tsx
{
  patternSummary.unaddressedComplaints > 0 && (
    <div className="mt-2 p-2 rounded-lg bg-amber-500/15 border border-amber-500/30 animate-pulse-slow">
      <div className="flex items-center justify-between">
        <span className="text-amber-400 text-xs font-semibold flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5" />
          {tInsights("needs_attention")}
        </span>
        <span className="bg-amber-500 text-black text-xs font-bold px-2 py-0.5 rounded-full">
          {patternSummary.unaddressedComplaints}
        </span>
      </div>
    </div>
  );
}
```

Also add this to your global CSS or tailwind config:

```css
@keyframes pulse-slow {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
}
.animate-pulse-slow {
  animation: pulse-slow 3s ease-in-out infinite;
}
```

FILES TO EDIT:

- components/reviews/rating-recovery-hero.tsx
- tailwind.config.ts (add animate-pulse-slow, or use inline style)

```

---

## PROMPT 5: "Great Performance" فوق + مشاكل تحت — تصميم متناقض

```

FIX: Contradictory messaging — positive hero badge followed immediately by negative issues.

PROBLEM:
The page layout flows as:

1. RatingRecoveryHero shows "Your Rating is Great!" with Excellent badge
2. Then RecoveryActions shows "Reply to Negative Reviews" with URGENT badge
3. Then insights show problems

This creates cognitive dissonance. A 4.8 rating business shouldn't see URGENT alerts.

FIX:
In `app/(dashboard)/dashboard/locations/[id]/reviews/page.tsx`, the RecoveryActions section
already has a threshold check:

```tsx
{(stats?.averageRating ?? 5) < 4.0 && (
  <RecoveryActions ... />
)}
```

But the threshold is too low. A 4.0 business still has issues. Change logic to:

1. For ratings >= 4.5: Show ONLY growth actions (get more reviews), hide urgent/high-impact
2. For ratings 3.5-4.4: Show all actions but tone down urgency
3. For ratings < 3.5: Show full urgent recovery mode

Update `components/reviews/recovery-actions.tsx` `generateRecoveryActions`:

```tsx
export function generateRecoveryActions(stats: {
  pendingCount: number;
  totalReviews: number;
  currentRating: number;
  topIssue?: { topic: string; count: number };
}): RecoveryAction[] {
  const actions: RecoveryAction[] = [];

  // HIGH RATING (4.5+): Only growth suggestions, no urgency
  if (stats.currentRating >= 4.5) {
    if (stats.pendingCount > 0) {
      actions.push({
        id: "reply-negative",
        type: "growth", // NOT urgent — just a suggestion
        title: `Reply to ${stats.pendingCount} Pending Review${stats.pendingCount > 1 ? "s" : ""}`,
        description: "Keep your response rate high",
        impact: 0.05,
        count: stats.pendingCount,
      });
    }

    actions.push({
      id: "get-reviews",
      type: "growth",
      title: "Get More 5-Star Reviews",
      description: "Maintain your excellent reputation",
      impact: 0.1,
      count: 10,
    });

    return actions;
  }

  // Existing logic for ratings < 4.5 ...
  // (keep current logic below here)
```

Also in `page.tsx`, update the threshold:

```tsx
{(stats?.averageRating ?? 5) < 4.5 && recoveryActions.length > 0 && (
  <RecoveryActions ... />
)}
```

FILES TO EDIT:

- components/reviews/recovery-actions.tsx (update generateRecoveryActions)
- app/(dashboard)/dashboard/locations/[id]/reviews/page.tsx (update threshold)

```

---

## PROMPT 6: Auto-Reply — لا يوجد preview أو sample قبل التفعيل

```

FIX: Auto-Reply settings panel lacks preview of what AI replies look like.

PROBLEM:
In `components/reviews/auto-reply-settings.tsx`, when user enables auto-reply,
there is NO preview of what kind of replies AI will generate. Users are trusting
AI to reply on their behalf without seeing an example. This reduces trust and adoption.

FIX:
Add a preview section that shows a sample AI reply when auto-reply is first enabled.

In `components/reviews/auto-reply-settings.tsx`, add after the scope selector section
(inside the expanded settings area):

```tsx
{
  /* Sample Reply Preview */
}
{
  state.enabled && (
    <div className="space-y-1.5">
      <Label className="text-[11px] text-zinc-300 flex items-center gap-1.5">
        <Eye className="w-3 h-3" />
        {t("preview_label")}
      </Label>
      <div className="bg-zinc-900/50 border border-white/10 rounded-lg p-2.5">
        <div className="flex items-center gap-1.5 mb-1.5">
          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
          <span className="text-zinc-500 text-[10px] ml-1">Sample Review</span>
        </div>
        <p className="text-zinc-500 text-[10px] italic mb-2">
          "Great food and amazing service!"
        </p>
        <div className="border-l-2 border-emerald-500/50 pl-2">
          <p className="text-zinc-400 text-[10px] leading-relaxed">
            {t("sample_reply_text")}
          </p>
        </div>
        <p className="text-zinc-600 text-[9px] mt-1.5">{t("preview_note")}</p>
      </div>
    </div>
  );
}
```

Add import for `Eye` from lucide-react.

Add translation keys:

```json
"preview_label": "Reply Preview",
"sample_reply_text": "Thank you so much for your kind words! We're delighted you enjoyed the food and service. We look forward to welcoming you back soon! 🙏",
"preview_note": "* Actual replies are personalized based on your Business DNA settings"
```

FILES TO EDIT:

- components/reviews/auto-reply-settings.tsx
- messages/en.json (add translation keys under auto_reply_settings)
- messages/ar.json (add Arabic translations)

```

---

## PROMPT 7: Auto-Reply فلاتر (All/4-5/1-3 Stars) غامضة — single vs multi select

```

FIX: Auto-Reply scope selector UX is unclear about single vs multi select behavior.

PROBLEM:
In the OLD auto-reply UI (first screenshot), when toggled ON, filter pills appear:
"All Reviews", "4-5 Stars", "1-3 Stars" — but it's unclear if these are:

- Tabs (single select)
- Multi-select toggles
- Currently active indicators

The NEW implementation in `auto-reply-settings.tsx` uses RadioGroup which is correct
(single select), but the old `auto-reply-card.tsx` component may still be used elsewhere.

FIX:
Verify only `auto-reply-settings.tsx` is used, and ensure clear visual feedback:

1. In `auto-reply-settings.tsx`, the RadioGroup is correct. But add visual confirmation
   when scope changes — show a brief toast or inline confirmation:

After `handleScopeChange` succeeds, add:

```tsx
toast.success(t("scope_saved"));
```

This is already there ✓

2. DELETE or deprecate the old `auto-reply-card.tsx` if it's not used anywhere:

Search the entire codebase for imports of `auto-reply-card`:

```bash
grep -r "auto-reply-card" --include="*.tsx" --include="*.ts" .
```

If only imported in test files or nowhere, delete `components/reviews/auto-reply-card.tsx`.

3. Add a tooltip/helper text next to each scope option explaining the behavior:

In the "All Reviews" option, the existing note is good:

```tsx
<ShieldCheck className="w-3 h-3 text-amber-400" />
<span className="text-[10px] text-amber-400">
  {t("negative_approval_note")}
</span>
```

But add similar note to "Positive Only":

```tsx
<div className="flex items-center gap-1 mt-1.5">
  <Zap className="w-3 h-3 text-emerald-400" />
  <span className="text-[10px] text-emerald-400">
    {t("positive_auto_posts")}
  </span>
</div>
```

Translation: "positive_auto_posts": "Auto-posts immediately without approval"

FILES TO EDIT:

- components/reviews/auto-reply-settings.tsx (add helper text)
- components/reviews/auto-reply-card.tsx (DELETE if unused)
- messages/en.json, messages/ar.json (add keys)

```

---

## PROMPT 8: Auto-Reply — لا يوجد log أو notification بعد الرد الأوتوماتيكي

```

FIX: No visible feedback after auto-reply processes reviews.

PROBLEM:
When auto-reply is enabled and processes reviews via `handle-new-review.ts` Inngest function,
the user has NO way to know:

- How many reviews were auto-replied today
- What replies were sent
- Which replies are pending approval

The `auto-reply-card.tsx` (old component) had placeholder stats:

```tsx
repliesSentToday = 0,
avgResponseTime = "< 1 hour",
pendingApproval = 0,
```

But these are hardcoded defaults, never fetched from the database.

FIX:
Create a new server action to fetch auto-reply stats and display them.

PART A: New action in `app/actions/auto-reply.ts`:

```tsx
const getAutoReplyStatsSchema = z.object({
  locationId: z.string().uuid(),
});

export const getAutoReplyStatsAction = createSafeAction(
  getAutoReplyStatsSchema,
  async (input, ctx) => {
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) throw new Error("Access denied");

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Count auto-replies posted today
    const [todayStats] = await db
      .select({ count: count() })
      .from(agentActions)
      .where(
        and(
          eq(agentActions.locationId, input.locationId),
          eq(agentActions.actionType, "reply_to_review"),
          eq(agentActions.status, "executed"),
          gte(agentActions.executedAt, today),
        ),
      );

    // Count pending approvals
    const [pendingStats] = await db
      .select({ count: count() })
      .from(agentActions)
      .where(
        and(
          eq(agentActions.locationId, input.locationId),
          eq(agentActions.actionType, "reply_to_review"),
          eq(agentActions.status, "pending_approval"),
        ),
      );

    return {
      repliesSentToday: Number(todayStats?.count ?? 0),
      pendingApproval: Number(pendingStats?.count ?? 0),
    };
  },
);
```

PART B: Display stats in `auto-reply-settings.tsx`:

Add state and fetch in the component:

```tsx
const [autoReplyStats, setAutoReplyStats] = useState<{
  repliesSentToday: number;
  pendingApproval: number;
} | null>(null);

useEffect(() => {
  if (!state.enabled) return;
  const loadStats = async () => {
    const result = await getAutoReplyStatsAction({ locationId });
    if (result.success && result.data) setAutoReplyStats(result.data);
  };
  void loadStats();
}, [locationId, state.enabled]);
```

Display inside the expanded section, after scope selector:

```tsx
{
  autoReplyStats && state.enabled && (
    <div className="grid grid-cols-2 gap-2">
      <div className="bg-zinc-900/50 rounded-lg p-2 text-center">
        <span className="text-emerald-400 text-lg font-bold block">
          {autoReplyStats.repliesSentToday}
        </span>
        <span className="text-zinc-500 text-[10px]">{t("sent_today")}</span>
      </div>
      <div className="bg-zinc-900/50 rounded-lg p-2 text-center">
        <span
          className={cn(
            "text-lg font-bold block",
            autoReplyStats.pendingApproval > 0
              ? "text-amber-400"
              : "text-zinc-400",
          )}
        >
          {autoReplyStats.pendingApproval}
        </span>
        <span className="text-zinc-500 text-[10px]">
          {t("pending_approval")}
        </span>
      </div>
    </div>
  );
}
```

FILES TO EDIT:

- app/actions/auto-reply.ts (add getAutoReplyStatsAction)
- components/reviews/auto-reply-settings.tsx (fetch and display stats)
- messages/en.json, messages/ar.json (add translation keys)

```

---

## PROMPT 9: ratingChange يُحسب من المراجعات المحملة فقط

```

FIX: ratingChangeThisMonth calculated from loaded reviews only, not all reviews.

PROBLEM:
In `page.tsx` line ~380, `ratingChangeThisMonth` is calculated from the `reviews` array
which only contains loaded reviews (infinite scroll). This gives inaccurate monthly trends.

```tsx
const ratingChangeThisMonth = useMemo(() => {
  // ... filters reviews array by date
  // This only has 20-40 loaded reviews, not all 424
}, [reviews]);
```

FIX:
Move this calculation to the server side. Add to `app/actions/review-patterns.ts`:

```tsx
const getRatingTrendSchema = z.object({
  locationId: z.string().uuid(),
});

export const getRatingTrendAction = createSafeAction(
  getRatingTrendSchema,
  async (input, ctx) => {
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) throw new Error("Access denied");

    const now = new Date();
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    // This month average
    const [thisMonth] = await db
      .select({
        avg: sql<number>`COALESCE(AVG(${reviews.starRating}), 0)`,
        count: count(),
      })
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, input.locationId),
          gte(reviews.reviewDate, startOfThisMonth),
        ),
      );

    // Last month average
    const [lastMonth] = await db
      .select({
        avg: sql<number>`COALESCE(AVG(${reviews.starRating}), 0)`,
        count: count(),
      })
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, input.locationId),
          gte(reviews.reviewDate, startOfLastMonth),
          sql`${reviews.reviewDate} <= ${endOfLastMonth}`,
        ),
      );

    const thisMonthAvg =
      Number(thisMonth?.count) > 0 ? Number(thisMonth.avg) : null;
    const lastMonthAvg =
      Number(lastMonth?.count) > 0 ? Number(lastMonth.avg) : null;

    const change =
      thisMonthAvg !== null && lastMonthAvg !== null
        ? Number((thisMonthAvg - lastMonthAvg).toFixed(1))
        : 0;

    return { ratingChange: change, thisMonthAvg, lastMonthAvg };
  },
);
```

In `page.tsx`:

1. Add state for ratingChange
2. Fetch from server action in useEffect
3. Remove the useMemo calculation
4. Pass server value to RatingRecoveryHero

FILES TO EDIT:

- app/actions/review-patterns.ts (add getRatingTrendAction)
- app/(dashboard)/dashboard/locations/[id]/reviews/page.tsx (use server data)

```

---

## PROMPT 10: API Route يرجع reply كـ object بينما page.tsx يتوقع string

```

FIX: Inconsistent reply format between API route and page component.

PROBLEM:
In `app/api/locations/[id]/reviews/route.ts` (line ~130), reply is transformed to an object:

```tsx
reply: review.reply ? {
  comment: review.reply,
  updateTime: review.createdAt?.toISOString() || new Date().toISOString(),
} : null,
```

But in `page.tsx`, the Review interface expects reply as a string:

```tsx
interface Review {
  reply?: string | null; // Fixed: reply is stored as plain string
}
```

And `getReviewsPageAction` returns reply as a plain string (correct).

The API route `/api/locations/[id]/reviews/route.ts` is INCONSISTENT with the server action.

FIX:
Update BOTH API routes to return reply as a plain string to match the database schema
and the page component expectation.

In `app/api/locations/[id]/reviews/route.ts`, change:

```tsx
// BEFORE
reply: review.reply ? {
  comment: review.reply,
  updateTime: review.createdAt?.toISOString() || new Date().toISOString(),
} : null,

// AFTER
reply: review.reply || null,
```

In `app/api/reviews/route.ts`, apply the same fix:

```tsx
// BEFORE
reply: review.reply ? {
  comment: review.reply,
  updateTime: review.createdAt?.toISOString() || new Date().toISOString(),
} : null,

// AFTER
reply: review.reply || null,
```

NOTE: Check if any frontend component consumes these API routes directly (not through
server actions). Search for fetch calls to these endpoints:

```bash
grep -r "api/locations.*reviews\|api/reviews" --include="*.tsx" --include="*.ts" src/ app/ components/ lib/
```

If any component reads `reply.comment`, it needs to be updated to read `reply` directly.

FILES TO EDIT:

- app/api/locations/[id]/reviews/route.ts
- app/api/reviews/route.ts

```

---

## تلخيص الأولويات

| # | الإصلاح | الأولوية | التعقيد |
|---|---------|----------|---------|
| 1 | Rating Distribution من الـ DB | 🔴 Critical | Medium |
| 2 | توحيد فئات Topics | 🔴 Critical | Medium |
| 3 | بارات نسبية في Sidebar | 🟡 Medium | Easy |
| 4 | بروز Needs Attention | 🟡 Medium | Easy |
| 5 | تعديل Recovery Actions threshold | 🔴 Critical | Medium |
| 6 | Auto-Reply preview | 🟡 Medium | Easy |
| 7 | حذف auto-reply-card القديم | 🟢 Low | Easy |
| 8 | Auto-Reply stats | 🟡 Medium | Medium |
| 9 | Rating trend من الـ DB | 🔴 Critical | Medium |
| 10 | Reply format inconsistency | 🟡 Medium | Easy |

**ترتيب التنفيذ المقترح:** 1 → 9 → 5 → 2 → 10 → 3 → 4 → 6 → 8 → 7
```
