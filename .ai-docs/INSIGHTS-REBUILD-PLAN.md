# 🎯 Insights Page - Complete Rebuild Plan v2.0

> **الهدف:** تحويل صفحة Insights من MVP ضعيف إلى منتج production-ready يكون game changer في السوق
> **الميزة التنافسية:** Geo-Grid Rank Tracking + بيانات لا يقدمها أحد

---

## 🚀 What Makes This Different (Competitive Edge)

### المنافسون يقدمون:

- ❌ Google API data فقط (الكل عنده نفس الشي)
- ❌ Rank tracking من نقطة واحدة
- ❌ بيانات سطحية

### NNH AI Studio يقدم:

- ✅ **Geo-Grid Rank Tracking** - تتبع الترتيب من شبكة نقاط جغرافية
- ✅ **Visual Coverage Map** - خريطة حرارية للهيمنة الجغرافية
- ✅ **Combined Data Layer** - Google API + DataForSEO + Internal Analytics
- ✅ **AI-Powered Insights** - توصيات ذكية بناءً على كل البيانات

---

## 📊 تحليل الوضع الحالي (MVP Problems)

### ❌ المشاكل الرئيسية:

1. **بيانات Mock:** الـ views, searches, actions كلها أرقام ثابتة/عشوائية
2. **لا Google API Integration:** لا يوجد تكامل حقيقي مع Google Business Performance API
3. **Charts غير موجودة:** placeholder text فقط "📊 Chart coming soon"
4. **Period switching لا يعمل:** تغيير الفترة لا يؤثر على البيانات
5. **Export لا يعمل:** زر بدون functionality
6. **Competitors فارغ تماماً:** "Coming soon" فقط
7. **الخريطة في locations غير مستغلة:** موجودة لكن بدون فائدة حقيقية

### ✅ ما هو موجود ويعمل:

- Schema للـ keywords و rank_history ✓
- Actions لإضافة/حذف/تحديث keywords (DataForSEO) ✓
- Ownership verification ✓
- Basic UI structure ✓
- **Google Maps component جاهز** (`components/locations/locations-map.tsx`) ✓
- DataForSEO integration ✓

---

## 🏗️ الخطة الجديدة - 5 Phases

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  Phase 1: Infrastructure (2 days)                                           │
│  └── Google Performance API + Data Layer + Caching                          │
├─────────────────────────────────────────────────────────────────────────────┤
│  Phase 1.5: Geo-Grid System (2 days) ⭐ GAME CHANGER                        │
│  └── Grid Tracking + Heatmap + Coverage Analysis                            │
├─────────────────────────────────────────────────────────────────────────────┤
│  Phase 2: Rankings Enhancement (1 day)                                      │
│  └── Keywords UI + Charts + History                                         │
├─────────────────────────────────────────────────────────────────────────────┤
│  Phase 3: Performance Dashboard (2 days)                                    │
│  └── Stats + Charts + AI Insights                                           │
├─────────────────────────────────────────────────────────────────────────────┤
│  Phase 4: Competitor Analysis (2 days) - Premium                            │
│  └── Discovery + Comparison + Alerts                                        │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Phase 1: 🔧 Infrastructure & Data Layer (يومين)

### 1.1 Google Business Performance API Integration

```typescript
// lib/google/performance-api.ts
export interface GooglePerformanceMetrics {
  // Views
  BUSINESS_IMPRESSIONS_DESKTOP_MAPS: number;
  BUSINESS_IMPRESSIONS_DESKTOP_SEARCH: number;
  BUSINESS_IMPRESSIONS_MOBILE_MAPS: number;
  BUSINESS_IMPRESSIONS_MOBILE_SEARCH: number;

  // Actions
  CALL_CLICKS: number;
  WEBSITE_CLICKS: number;
  BUSINESS_DIRECTION_REQUESTS: number;
  BUSINESS_BOOKINGS: number;
  BUSINESS_CONVERSATIONS: number;

  // Discovery
  QUERIES_DIRECT: number;
  QUERIES_INDIRECT: number;
  QUERIES_CHAIN: number;
}

export async function fetchPerformanceMetrics(
  locationId: string,
  startDate: Date,
  endDate: Date,
): Promise<GooglePerformanceMetrics>;
```

### 1.2 Combined Data Layer Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    NNH Insights Data Layer                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────────┐  ┌──────────────────┐  ┌───────────────┐ │
│  │  Google API      │  │  DataForSEO      │  │  Internal     │ │
│  │  (Performance)   │  │  (Rankings)      │  │  (Reviews)    │ │
│  │                  │  │                  │  │               │ │
│  │  • Views         │  │  • Rank Tracking │  │  • Sentiment  │ │
│  │  • Actions       │  │  • Geo-Grid      │  │  • Response   │ │
│  │  • Searches      │  │  • Competitors   │  │  • Patterns   │ │
│  └────────┬─────────┘  └────────┬─────────┘  └───────┬───────┘ │
│           │                     │                     │         │
│           └──────────────┬──────┴─────────────────────┘         │
│                          ▼                                       │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │              Data Aggregation & AI Processing               ││
│  │  • Normalize & merge data from all sources                  ││
│  │  • Calculate derived metrics & trends                       ││
│  │  • Generate AI-powered insights & recommendations           ││
│  │  • Detect anomalies & opportunities                         ││
│  └─────────────────────────────────────────────────────────────┘│
│                              │                                   │
│                              ▼                                   │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                   PostgreSQL + Redis Cache                  ││
│  │  • location_performance_cache (4h TTL)                      ││
│  │  • geo_grid_results (24h TTL)                               ││
│  │  • competitor_snapshots (12h TTL)                           ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

### 1.3 Database Schema Updates

```sql
-- Performance metrics cache
CREATE TABLE location_performance_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
  period_start TIMESTAMP NOT NULL,
  period_end TIMESTAMP NOT NULL,
  metrics JSONB NOT NULL,
  source VARCHAR(50) DEFAULT 'google_api',
  fetched_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP NOT NULL,

  UNIQUE(location_id, period_start, period_end)
);

CREATE INDEX idx_perf_cache_location ON location_performance_cache(location_id);
CREATE INDEX idx_perf_cache_expires ON location_performance_cache(expires_at);
```

### 1.4 Files to Create

```
lib/
├── google/
│   ├── performance-api.ts      # Google Business Profile Performance API
│   ├── oauth-refresh.ts        # Token refresh handling
│   └── types/
│       └── performance.ts      # Type definitions
├── services/
│   └── insights-service.ts     # Business logic aggregation
└── cache/
    └── insights-cache.ts       # Redis/memory caching
```

---

## Phase 1.5: 🌐 Geo-Grid Rank Tracking (يومين) ⭐ GAME CHANGER

### لماذا هذا مهم؟

```
المشكلة: الترتيب في Local Pack يتغير حسب موقع الباحث!

مثال: "أفضل مطعم بيتزا"
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
│ موقع الباحث          │ ترتيبك │ المنافس A │ المنافس B │
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
│ 1 كم شمال عملك       │   #1   │    #2     │    #3     │
│ 2 كم جنوب عملك       │   #3   │    #1     │    #2     │
│ 5 كم شرق عملك        │   #7   │    #2     │    #1     │
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

الحل: Geo-Grid - نفحص من شبكة نقاط جغرافية!
```

### 1.5.1 Visual Concept

```
┌─────────────────────────────────────────────────────────────────┐
│  Geo-Grid Rank Tracking - "Best Pizza Dubai"                    │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│     Grid 5×5 (25 نقطة) - Radius: 5km                           │
│                                                                 │
│     ┌─────┬─────┬─────┬─────┬─────┐                            │
│     │ #12 │ #8  │ #5  │ #7  │ #15 │                            │
│     │ 🔴  │ 🟡  │ 🟢  │ 🟡  │ 🔴  │                            │
│     ├─────┼─────┼─────┼─────┼─────┤                            │
│     │ #7  │ #3  │ #2  │ #4  │ #9  │                            │
│     │ 🟡  │ 🟢  │ 🟢  │ 🟢  │ 🟡  │                            │
│     ├─────┼─────┼─────┼─────┼─────┤                            │
│     │ #4  │ #1  │ ⭐  │ #1  │ #5  │  ⭐ = موقع عملك            │
│     │ 🟢  │ 🟢  │ #1  │ 🟢  │ 🟢  │                            │
│     ├─────┼─────┼─────┼─────┼─────┤                            │
│     │ #6  │ #2  │ #2  │ #3  │ #8  │                            │
│     │ 🟡  │ 🟢  │ 🟢  │ 🟢  │ 🟡  │                            │
│     ├─────┼─────┼─────┼─────┼─────┤                            │
│     │ #11 │ #7  │ #4  │ #6  │ #13 │                            │
│     │ 🔴  │ 🟡  │ 🟢  │ 🟡  │ 🔴  │                            │
│     └─────┴─────┴─────┴─────┴─────┘                            │
│                                                                 │
│     🟢 Top 3 (44%)  🟡 Top 10 (36%)  🔴 Below 10 (20%)         │
│                                                                 │
│     📊 Coverage Score: 72/100                                   │
│     📈 Avg Position: #5.2                                       │
│     🎯 Best Position: #1 (3 points)                             │
│     ⚠️ Weakest Area: North-East corner                          │
└─────────────────────────────────────────────────────────────────┘
```

### 1.5.2 Database Schema

```sql
-- Geo-Grid tracking configuration
CREATE TABLE geo_grid_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  keyword_id UUID REFERENCES keywords(id) ON DELETE CASCADE,
  grid_size INTEGER NOT NULL DEFAULT 5, -- 3, 5, or 7
  radius_km DECIMAL(5,2) NOT NULL DEFAULT 5.0,
  center_lat DECIMAL(10,7) NOT NULL,
  center_lng DECIMAL(10,7) NOT NULL,
  is_active BOOLEAN DEFAULT true,
  check_frequency VARCHAR(20) DEFAULT 'weekly', -- daily, twice_weekly, weekly
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),

  UNIQUE(keyword_id)
);

-- Geo-Grid tracking results
CREATE TABLE geo_grid_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  config_id UUID REFERENCES geo_grid_configs(id) ON DELETE CASCADE,

  -- Grid metadata
  grid_size INTEGER NOT NULL,
  total_points INTEGER NOT NULL,

  -- Results (JSON array of points)
  -- [{lat, lng, rank, competitors: [{name, rank}]}]
  points JSONB NOT NULL,

  -- Aggregated stats
  avg_rank DECIMAL(5,2),
  top3_count INTEGER DEFAULT 0,
  top3_percentage DECIMAL(5,2),
  top10_count INTEGER DEFAULT 0,
  top10_percentage DECIMAL(5,2),
  not_ranking_count INTEGER DEFAULT 0,
  coverage_score INTEGER, -- 0-100

  -- Comparison with previous check
  rank_improved_count INTEGER DEFAULT 0,
  rank_declined_count INTEGER DEFAULT 0,

  -- Metadata
  checked_at TIMESTAMP DEFAULT NOW(),
  task_ids TEXT[], -- DataForSEO task IDs

  INDEX idx_grid_results_config ON geo_grid_results(config_id),
  INDEX idx_grid_results_checked ON geo_grid_results(checked_at DESC)
);

-- RLS Policies
-- (Similar ownership chain as keywords)
```

### 1.5.3 DataForSEO Integration

```typescript
// lib/seo/geo-grid-service.ts

export interface GeoGridPoint {
  lat: number;
  lng: number;
  rank: number | null;
  competitors: Array<{
    name: string;
    rank: number;
    placeId?: string;
  }>;
}

export interface GeoGridResult {
  configId: string;
  gridSize: number;
  points: GeoGridPoint[];
  stats: {
    avgRank: number;
    top3Count: number;
    top3Percentage: number;
    top10Count: number;
    top10Percentage: number;
    notRankingCount: number;
    coverageScore: number;
  };
  checkedAt: Date;
}

/**
 * Generate grid points around a center location
 */
export function generateGridPoints(
  center: { lat: number; lng: number },
  gridSize: 3 | 5 | 7,
  radiusKm: number,
): Array<{ lat: number; lng: number }> {
  const points: Array<{ lat: number; lng: number }> = [];
  const step = (radiusKm * 2) / (gridSize - 1);

  // Convert km to degrees (approximate)
  const latDegPerKm = 1 / 111;
  const lngDegPerKm = 1 / (111 * Math.cos((center.lat * Math.PI) / 180));

  const halfGrid = Math.floor(gridSize / 2);

  for (let row = -halfGrid; row <= halfGrid; row++) {
    for (let col = -halfGrid; col <= halfGrid; col++) {
      points.push({
        lat: center.lat + row * step * latDegPerKm,
        lng: center.lng + col * step * lngDegPerKm,
      });
    }
  }

  return points;
}

/**
 * Check rank for all grid points using DataForSEO
 * Uses batch API for efficiency
 */
export async function checkGeoGridRank(
  keyword: string,
  businessName: string,
  gridPoints: Array<{ lat: number; lng: number }>,
  languageCode: string = "en",
): Promise<GeoGridPoint[]>;
```

### 1.5.4 Pricing by Plan

```typescript
// DataForSEO costs per check
// Google Maps SERP: ~0.1 credits per location

const GEO_GRID_LIMITS = {
  free: null, // لا يوجد
  starter: {
    gridSize: 3, // 9 points = ~0.9 credits
    frequency: "weekly",
    maxKeywords: 3,
  },
  pro: {
    gridSize: 5, // 25 points = ~2.5 credits
    frequency: "twice_weekly",
    maxKeywords: 10,
  },
  agency: {
    gridSize: 7, // 49 points = ~4.9 credits
    frequency: "daily",
    maxKeywords: 50,
  },
} as const;
```

### 1.5.5 Map Component (Reuse & Enhance)

```typescript
// components/insights/geo-grid-map.tsx
// Built on top of existing locations-map.tsx

"use client";

import { useEffect, useRef, useState } from "react";
import { GeoGridResult, GeoGridPoint } from "@/lib/seo/geo-grid-service";

interface GeoGridMapProps {
  result: GeoGridResult;
  businessLocation: { lat: number; lng: number };
  onPointClick?: (point: GeoGridPoint) => void;
}

// Reuse dark map styles from locations-map.tsx
import { darkMapStyles } from "@/components/locations/locations-map";

export function GeoGridMap({
  result,
  businessLocation,
  onPointClick,
}: GeoGridMapProps) {
  // ... implementation using existing Google Maps setup
  // Key differences:
  // 1. Grid markers instead of location markers
  // 2. Color coding by rank (green/yellow/red)
  // 3. Heatmap overlay option
  // 4. Click to see competitors at that point
}

function getGridPointColor(rank: number | null): string {
  if (rank === null) return "#6b7280"; // gray - not ranking
  if (rank <= 3) return "#22c55e"; // green - top 3
  if (rank <= 10) return "#eab308"; // yellow - top 10
  return "#ef4444"; // red - below 10
}
```

### 1.5.6 UI Components

```
components/insights/
├── geo-grid/
│   ├── index.ts
│   ├── geo-grid-map.tsx        # Interactive map with grid overlay
│   ├── geo-grid-setup.tsx      # Configure grid (size, radius, center)
│   ├── geo-grid-stats.tsx      # Coverage score, averages, etc.
│   ├── geo-grid-comparison.tsx # Compare with previous checks
│   ├── geo-grid-heatmap.tsx    # Heatmap visualization option
│   └── point-detail-sheet.tsx  # Click on point → see competitors
```

---

## Phase 2: 📈 Rankings Enhancement (يوم واحد)

### 2.1 تحسين UI للـ Keywords

```
┌─────────────────────────────────────────────────────────────────┐
│  Keyword Rankings                              [+ Add] [↻ All]  │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │ "best pizza dubai"                                          ││
│  │ ┌──────────────────────────────────────────────────────┐   ││
│  │ │  Current: #4  │  Change: ↑ +2  │  Best: #2  │  Grid: 72%│ ││
│  │ └──────────────────────────────────────────────────────┘   ││
│  │ ┌──────────────────────────────────────────────────────┐   ││
│  │ │  📈 Sparkline chart (last 30 days)                    │   ││
│  │ └──────────────────────────────────────────────────────┘   ││
│  │ Last checked: 2 hours ago                    [↻] [🗑️] [📊] ││
│  └─────────────────────────────────────────────────────────────┘│
│                                                                 │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │ "italian restaurant marina"                                 ││
│  │ ...                                                         ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘

[📊] = Open Geo-Grid Map for this keyword
```

### 2.2 Add Keyword Modal

```typescript
// components/insights/add-keyword-dialog.tsx

interface AddKeywordDialogProps {
  locationId: string;
  locationCenter: { lat: number; lng: number };
  plan: "starter" | "pro" | "agency";
  currentKeywordCount: number;
  maxKeywords: number;
}

// Features:
// - Keyword input with suggestions
// - Grid size selection (based on plan)
// - Radius adjustment (1-10 km)
// - Preview grid on mini-map
// - Estimate credits cost
```

### 2.3 Rank History Chart

```typescript
// components/insights/rank-history-chart.tsx
// Using Recharts

<LineChart data={history}>
  <XAxis dataKey="date" />
  <YAxis reversed domain={[1, 20]} />
  <Line
    type="monotone"
    dataKey="rank"
    stroke="#22c55e"
    dot={{ fill: '#22c55e' }}
  />
  <Tooltip />
</LineChart>
```

---

## Phase 3: 📊 Performance Dashboard (يومين)

### 3.1 Stats Cards (Top Section)

```
┌────────────────┬────────────────┬────────────────┬────────────────┐
│  Profile Views │  Search Queries│ Customer Acts  │  Geo Coverage  │
│     1,234      │      567       │      89        │     72%        │
│    ↑ +12%      │    ↓ -5%       │    ↑ +23%      │    ↑ +8%       │
│                │                │                │                │
│  Maps: 892     │  Direct: 234   │  Calls: 45     │  Top 3: 44%    │
│  Search: 342   │  Discovery: 333│  Dirs: 32      │  Avg: #5.2     │
└────────────────┴────────────────┴────────────────┴────────────────┘
```

### 3.2 Main Content - Tabs

```
┌─────────────────────────────────────────────────────────────────┐
│  [Overview] [Rankings] [Geo-Grid] [Competitors]                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  OVERVIEW TAB:                                                  │
│  ┌────────────────────────────────────────────────────────────┐│
│  │  Views Over Time (Line Chart)                              ││
│  │  - Maps views, Search views, Total                         ││
│  └────────────────────────────────────────────────────────────┘│
│                                                                 │
│  ┌──────────────────────┬─────────────────────────────────────┐│
│  │  Customer Actions    │  Search Queries Breakdown           ││
│  │  (Donut Chart)       │  (Bar Chart)                        ││
│  └──────────────────────┴─────────────────────────────────────┘│
│                                                                 │
│  ┌────────────────────────────────────────────────────────────┐│
│  │  🤖 AI Insights                                            ││
│  │  • Your direction requests increased 23% - peak hours...   ││
│  │  • Ranking dropped for "pizza delivery" - consider...      ││
│  │  • Competitor "XYZ" gained 15 reviews this week            ││
│  └────────────────────────────────────────────────────────────┘│
│                                                                 │
│  GEO-GRID TAB:                                                  │
│  ┌────────────────────────────────────────────────────────────┐│
│  │  [Select Keyword ▼]                     [Run Check] [Export]││
│  │  ┌──────────────────────────────────────────────────────┐  ││
│  │  │                                                      │  ││
│  │  │              Interactive Geo-Grid Map                │  ││
│  │  │              (Full width, 500px height)              │  ││
│  │  │                                                      │  ││
│  │  └──────────────────────────────────────────────────────┘  ││
│  │                                                             ││
│  │  Coverage: 72%  │  Avg Rank: #5.2  │  Top 3: 11/25 points  ││
│  └────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

### 3.3 AI Insights Generation

```typescript
// lib/ai/insights-generator.ts

export interface InsightRecommendation {
  type: "opportunity" | "warning" | "achievement" | "tip";
  priority: "high" | "medium" | "low";
  title: string;
  description: string;
  action?: {
    label: string;
    href: string;
  };
  metrics?: Record<string, number>;
}

export async function generateInsights(
  performanceData: PerformanceMetrics,
  rankingData: KeywordWithGrid[],
  reviewData: ReviewMetrics,
): Promise<InsightRecommendation[]> {
  // AI analysis using Gemini
  // Patterns to detect:
  // - Ranking drops in specific areas
  // - Performance anomalies
  // - Competitor movements
  // - Optimization opportunities
}
```

---

## Phase 4: 🏆 Competitor Analysis (يومين) - Premium Feature

### 4.1 Competitor Discovery

```typescript
// lib/services/competitor-service.ts

export async function discoverCompetitors(
  locationId: string,
  category: string,
  center: { lat: number; lng: number },
  radiusKm: number = 5,
): Promise<Competitor[]> {
  // Use DataForSEO Google Maps API to find:
  // - Businesses in same category
  // - Within specified radius
  // - Sorted by prominence/rating
}
```

### 4.2 Competitor Tracking

```sql
CREATE TABLE competitor_tracking (
  id UUID PRIMARY KEY,
  location_id UUID REFERENCES locations(id),
  competitor_place_id TEXT NOT NULL,
  competitor_name TEXT NOT NULL,
  competitor_rating DECIMAL(2,1),
  competitor_review_count INTEGER,
  added_at TIMESTAMP DEFAULT NOW(),

  UNIQUE(location_id, competitor_place_id)
);

CREATE TABLE competitor_snapshots (
  id UUID PRIMARY KEY,
  tracking_id UUID REFERENCES competitor_tracking(id),
  rating DECIMAL(2,1),
  review_count INTEGER,
  recent_reviews JSONB, -- Last 5 reviews
  rank_for_keywords JSONB, -- {keyword: rank}
  captured_at TIMESTAMP DEFAULT NOW()
);
```

### 4.3 Comparison Dashboard

```
┌─────────────────────────────────────────────────────────────────┐
│  Competitor Analysis                              [Pro Feature] │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  Your Business vs Top 3 Competitors                             │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │           │  You   │ Comp A │ Comp B │ Comp C │ Category   ││
│  │───────────┼────────┼────────┼────────┼────────┼────────────││
│  │ Rating    │  4.5⭐ │  4.3⭐ │  4.7⭐ │  4.1⭐ │   4.2⭐    ││
│  │ Reviews   │  234   │  456   │  189   │  312   │   298      ││
│  │ Photos    │  45    │  67    │  23    │  89    │   56       ││
│  │ Posts/mo  │  12    │  4     │  8     │  2     │   6        ││
│  │ Response  │  89%   │  45%   │  92%   │  23%   │   62%      ││
│  └─────────────────────────────────────────────────────────────┘│
│                                                                 │
│  Ranking Comparison (for "best pizza dubai")                    │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │  📊 Spider/Radar chart                                      ││
│  │  - Coverage area comparison                                 ││
│  │  - Who dominates which areas                                ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

---

## 📁 Final File Structure

```
app/
├── (dashboard)/dashboard/locations/[id]/insights/
│   ├── page.tsx                    # Server Component
│   ├── insights-client.tsx         # Main Client Component
│   ├── loading.tsx                 # Loading skeleton
│   └── _components/
│       ├── index.ts
│       ├── insights-header.tsx     # Title + period selector + export
│       ├── stats-overview.tsx      # 4 stat cards
│       ├── tabs-container.tsx      # Tab navigation
│       │
│       ├── overview/
│       │   ├── views-chart.tsx
│       │   ├── actions-chart.tsx
│       │   ├── searches-chart.tsx
│       │   └── ai-insights.tsx
│       │
│       ├── rankings/
│       │   ├── keywords-list.tsx
│       │   ├── keyword-card.tsx
│       │   ├── add-keyword-dialog.tsx
│       │   ├── rank-history-chart.tsx
│       │   └── sparkline.tsx
│       │
│       ├── geo-grid/
│       │   ├── geo-grid-map.tsx        # ⭐ Key component
│       │   ├── geo-grid-setup.tsx
│       │   ├── geo-grid-stats.tsx
│       │   ├── geo-grid-legend.tsx
│       │   └── point-detail-sheet.tsx
│       │
│       ├── competitors/
│       │   ├── competitor-list.tsx
│       │   ├── add-competitor.tsx
│       │   ├── comparison-table.tsx
│       │   └── comparison-chart.tsx
│       │
│       └── shared/
│           ├── period-selector.tsx
│           ├── export-menu.tsx
│           └── skeletons.tsx

├── actions/
│   ├── insights/
│   │   ├── index.ts
│   │   ├── performance.ts          # Fetch/refresh performance data
│   │   ├── geo-grid.ts             # Grid operations
│   │   └── export.ts               # Export to CSV/PDF
│   ├── rank-tracker.ts             # Existing - keep
│   ├── seo-rankings.ts             # Existing - keep
│   └── competitors.ts              # NEW

├── data/
│   └── insights.ts                 # Complete rewrite

lib/
├── google/
│   ├── performance-api.ts
│   ├── oauth-refresh.ts
│   └── types/
│       └── performance.ts

├── seo/
│   ├── rank-service.ts             # Existing - enhance
│   ├── geo-grid-service.ts         # NEW ⭐
│   └── competitor-service.ts       # NEW

├── services/
│   └── insights-service.ts

├── ai/
│   └── insights-generator.ts       # AI recommendations

└── cache/
    └── insights-cache.ts

components/
├── locations/
│   ├── locations-map.tsx           # Existing - refactor for reuse
│   └── ...
└── insights/                       # NEW folder (from _components above)
```

---

## 📅 Implementation Timeline

| Phase     | Task                               | Duration | Priority    |
| --------- | ---------------------------------- | -------- | ----------- |
| **1.1**   | Google Performance API Integration | 1 day    | 🔴 Critical |
| **1.2**   | Data Layer Rewrite                 | 0.5 day  | 🔴 Critical |
| **1.3**   | Caching Implementation             | 0.5 day  | 🟡 High     |
| **1.5.1** | Geo-Grid Database Schema           | 0.5 day  | 🔴 Critical |
| **1.5.2** | Geo-Grid DataForSEO Integration    | 0.5 day  | 🔴 Critical |
| **1.5.3** | Geo-Grid Map Component             | 1 day    | 🔴 Critical |
| **2.1**   | Rankings UI Enhancement            | 0.5 day  | 🟡 High     |
| **2.2**   | Rank History Charts                | 0.5 day  | 🟡 High     |
| **3.1**   | Stats Cards                        | 0.5 day  | 🔴 Critical |
| **3.2**   | Main Charts (Recharts)             | 1 day    | 🔴 Critical |
| **3.3**   | AI Insights Generation             | 0.5 day  | 🟡 High     |
| **4.1**   | Competitor Discovery               | 1 day    | 🟢 Medium   |
| **4.2**   | Comparison Dashboard               | 1 day    | 🟢 Medium   |

**Total: ~9-10 days**

---

## 💰 Pricing & Limits

| Feature           | Free  | Starter | Pro      | Agency    |
| ----------------- | ----- | ------- | -------- | --------- |
| Performance Stats | Basic | Full    | Full     | Full      |
| Keywords          | 1     | 5       | 20       | Unlimited |
| Geo-Grid          | ❌    | 3×3     | 5×5      | 7×7       |
| Grid Frequency    | -     | Weekly  | 2x/week  | Daily     |
| Competitors       | ❌    | ❌      | 5        | 20        |
| Export            | ❌    | CSV     | CSV+PDF  | All       |
| AI Insights       | ❌    | Basic   | Advanced | Advanced  |

---

## ✅ Definition of Done

### Functional Requirements

- [ ] Real performance data from Google API
- [ ] Interactive charts with Recharts
- [ ] Working period selector (7d/30d/90d)
- [ ] Keyword tracking with real rankings
- [ ] **Geo-Grid tracking with visual map** ⭐
- [ ] **Coverage score calculation** ⭐
- [ ] Export to CSV/PDF
- [ ] AI-powered insights
- [ ] Competitor tracking (Pro+)
- [ ] Responsive design
- [ ] RTL support (Arabic)

### Non-Functional Requirements

- [ ] Page load < 2 seconds
- [ ] API caching with appropriate TTL
- [ ] Error boundaries
- [ ] Loading skeletons
- [ ] Proper error messages
- [ ] Accessibility compliance
- [ ] Plan-based feature gating

---

## 🚀 Next Steps

1. **✅ خطة محدثة** - جاهزة مع Geo-Grid
2. **قرر:** نبدأ بأي phase؟
   - Option A: Phase 1 + 1.5 (Infrastructure + Geo-Grid) - الأساس
   - Option B: Phase 3 (UI) مع mock data - نشوف الشكل أولاً
   - Option C: Phase 1.5 فقط (Geo-Grid) - الميزة التنافسية
3. **Start Implementation!**

---

_Created: January 2026_
_Version: 2.0 - Added Geo-Grid Tracking_
