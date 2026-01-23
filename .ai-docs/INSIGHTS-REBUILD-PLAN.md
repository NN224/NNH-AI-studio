# 🎯 Insights Page - The Ultimate Plan v3.0

> **الهدف:** نظام Business Intelligence كامل - ليس مجرد عرض بيانات
> **الفلسفة:** من "ماذا حدث؟" إلى "لماذا حدث؟" إلى "ماذا سيحدث غداً؟"
> **المستوى:** Enterprise-grade، مثل Semrush و BrightLocal لكن بسعر معقول

---

## 🧠 The Philosophy Shift

````text
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│   v1.0 (MVP)              v2.0 (Reporting)         v3.0 (Intelligence)     │
│   ──────────              ────────────────         ────────────────────     │
│                                                                             │
│   Mock Data               Real Data                Real + Analyzed Data     │
│   Static Charts           Interactive Charts       Smart Charts + Context   │
│   No insights             Basic insights           AI-Powered Intelligence  │
│                                                                             │
│   "Here's numbers"        "What happened?"         "Why? What's next?"      │
│                                                                             │
│   ❌ Current State        ✅ Foundation            🎯 THE GOAL              │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```text

---

## 🏗️ Complete Architecture Overview

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                        NNH AI Studio - Insights Engine v3.0                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  DATA SOURCES                                                               │
│  ────────────                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │  Google API  │  │  DataForSEO  │  │   Internal   │  │   Events     │    │
│  │  Performance │  │   Rankings   │  │   Reviews    │  │   Timeline   │    │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘    │
│         │                 │                 │                 │             │
│         └─────────────────┴─────────────────┴─────────────────┘             │
│                                    │                                        │
│                                    ▼                                        │
│  PROCESSING LAYER                                                           │
│  ────────────────                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                     Data Aggregation Service                         │   │
│  │  • Normalize & merge from all sources                                │   │
│  │  • Calculate derived metrics & trends                                │   │
│  │  • Store in cache (Redis) + DB (PostgreSQL)                          │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                    │                                        │
│         ┌──────────────────────────┼──────────────────────────┐            │
│         │                          │                          │            │
│         ▼                          ▼                          ▼            │
│  ┌─────────────────┐  ┌─────────────────────┐  ┌─────────────────────┐    │
│  │ 🔗 Correlation  │  │ 🔮 Predictive       │  │ 🌐 Geo-Grid        │    │
│  │    Engine       │  │    Analytics        │  │    Analysis        │    │
│  │                 │  │                     │  │                    │    │
│  │ "Why did this  │  │ "What will happen   │  │ "Where am I        │    │
│  │  happen?"      │  │  tomorrow?"         │  │  ranking?"         │    │
│  └────────┬────────┘  └──────────┬──────────┘  └─────────┬──────────┘    │
│           │                      │                       │               │
│           └──────────────────────┴───────────────────────┘               │
│                                  │                                        │
│                                  ▼                                        │
│  INTELLIGENCE LAYER                                                       │
│  ──────────────────                                                       │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                    💬 Conversational AI Agent                        │  │
│  │  • Gemini with Function Calling                                      │  │
│  │  • Access to all analytics data                                      │  │
│  │  • Natural language Q&A                                              │  │
│  │  • Proactive warnings & recommendations                              │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                  │                                        │
│                                  ▼                                        │
│  OUTPUT LAYER                                                             │
│  ────────────                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  📊 Charts   │  │  📈 Forecasts│  │  🗺️ Geo-Map │  │  📄 Reports  │  │
│  │  Dashboard   │  │  & Warnings  │  │  Heatmap    │  │  Automated   │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘  │
│                                                                           │
└───────────────────────────────────────────────────────────────────────────┘
````

---

## 📦 Complete Database Schema

```sql
-- ============================================================================
-- SECTION 1: PERFORMANCE DATA
-- ============================================================================

-- Performance metrics cache (from Google API)
CREATE TABLE location_performance_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
  period_start TIMESTAMP NOT NULL,
  period_end TIMESTAMP NOT NULL,

  -- Raw metrics from Google
  metrics JSONB NOT NULL,
  /*
  {
    "views": { "maps_desktop": 100, "maps_mobile": 200, "search_desktop": 50, "search_mobile": 150 },
    "actions": { "calls": 45, "directions": 32, "website": 28, "bookings": 12 },
    "searches": { "direct": 234, "discovery": 333, "branded": 45 }
  }
  */

  -- Calculated aggregates
  total_views INTEGER,
  total_actions INTEGER,

  source VARCHAR(50) DEFAULT 'google_api',
  fetched_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP NOT NULL,

  UNIQUE(location_id, period_start, period_end)
);

CREATE INDEX idx_perf_cache_location ON location_performance_cache(location_id);
CREATE INDEX idx_perf_cache_expires ON location_performance_cache(expires_at);
CREATE INDEX idx_perf_cache_period ON location_performance_cache(period_start, period_end);

-- ============================================================================
-- SECTION 2: GEO-GRID TRACKING ⭐
-- ============================================================================

-- Geo-Grid configuration per keyword
CREATE TABLE geo_grid_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  keyword_id UUID REFERENCES keywords(id) ON DELETE CASCADE,

  -- Grid settings
  grid_size INTEGER NOT NULL DEFAULT 5 CHECK (grid_size IN (3, 5, 7)),
  radius_km DECIMAL(5,2) NOT NULL DEFAULT 5.0,
  center_lat DECIMAL(10,7) NOT NULL,
  center_lng DECIMAL(10,7) NOT NULL,

  -- Scheduling
  check_frequency VARCHAR(20) DEFAULT 'weekly' CHECK (check_frequency IN ('daily', 'twice_weekly', 'weekly')),
  next_check_at TIMESTAMP,

  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),

  UNIQUE(keyword_id)
);

-- Geo-Grid results (snapshots for history)
CREATE TABLE geo_grid_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  config_id UUID REFERENCES geo_grid_configs(id) ON DELETE CASCADE,

  -- Grid metadata
  grid_size INTEGER NOT NULL,
  total_points INTEGER NOT NULL,

  -- Results - array of points
  points JSONB NOT NULL,
  /*
  [
    { "lat": 25.2048, "lng": 55.2708, "rank": 3, "competitors": [{"name": "Pizza Hut", "rank": 1}, {"name": "Dominos", "rank": 2}] },
    { "lat": 25.2148, "lng": 55.2808, "rank": null, "competitors": [...] }, -- null = not ranking
    ...
  ]
  */

  -- Aggregated statistics
  avg_rank DECIMAL(5,2),
  median_rank DECIMAL(5,2),
  best_rank INTEGER,
  worst_rank INTEGER,

  -- Coverage metrics
  top3_count INTEGER DEFAULT 0,
  top3_percentage DECIMAL(5,2),
  top10_count INTEGER DEFAULT 0,
  top10_percentage DECIMAL(5,2),
  not_ranking_count INTEGER DEFAULT 0,
  coverage_score INTEGER CHECK (coverage_score BETWEEN 0 AND 100),

  -- Comparison with previous
  prev_result_id UUID REFERENCES geo_grid_results(id),
  rank_improved_count INTEGER DEFAULT 0,
  rank_declined_count INTEGER DEFAULT 0,
  coverage_change DECIMAL(5,2), -- +5.2 or -3.1

  -- Metadata
  checked_at TIMESTAMP DEFAULT NOW(),
  check_duration_ms INTEGER,
  task_ids TEXT[], -- DataForSEO task IDs for debugging
  credits_used DECIMAL(8,4)
);

CREATE INDEX idx_grid_results_config ON geo_grid_results(config_id);
CREATE INDEX idx_grid_results_checked ON geo_grid_results(checked_at DESC);

-- ============================================================================
-- SECTION 3: CORRELATION ENGINE 🔗 (NEW!)
-- ============================================================================

-- Timeline of all events (for correlation analysis)
CREATE TABLE insight_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES locations(id) ON DELETE CASCADE,

  -- Event classification
  event_type VARCHAR(50) NOT NULL,
  /*
  Types:
  - 'post_published'     : New post created
  - 'review_received'    : New review (positive/negative)
  - 'review_responded'   : Owner responded to review
  - 'profile_updated'    : Description, hours, attributes changed
  - 'photo_added'        : New photo uploaded
  - 'rank_change'        : Significant rank movement (+/- 3 positions)
  - 'competitor_change'  : Competitor gained/lost reviews
  - 'grid_coverage_change' : Geo coverage significant change
  */
  event_category VARCHAR(30) NOT NULL, -- 'content', 'engagement', 'ranking', 'competitor'

  -- Event details
  event_date TIMESTAMP NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,

  -- Impact analysis (calculated by AI)
  impact_score INTEGER CHECK (impact_score BETWEEN -100 AND 100), -- negative = bad, positive = good
  impact_metrics JSONB, -- which metrics were affected
  /*
  {
    "views_change": +15,
    "directions_change": +8,
    "correlation_confidence": 0.85
  }
  */

  -- Reference to source
  source_type VARCHAR(50), -- 'post', 'review', 'profile', 'keyword', etc.
  source_id UUID,

  -- Metadata
  metadata JSONB,
  is_significant BOOLEAN DEFAULT false, -- AI marks important events
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_events_location ON insight_events(location_id);
CREATE INDEX idx_events_date ON insight_events(event_date DESC);
CREATE INDEX idx_events_type ON insight_events(event_type);
CREATE INDEX idx_events_significant ON insight_events(location_id, is_significant) WHERE is_significant = true;

-- ============================================================================
-- SECTION 4: PREDICTIVE ANALYTICS 🔮 (NEW!)
-- ============================================================================

-- Predictions and forecasts
CREATE TABLE insight_predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES locations(id) ON DELETE CASCADE,

  -- Prediction target
  metric_name VARCHAR(50) NOT NULL, -- 'total_views', 'calls', 'keyword_rank', etc.
  target_keyword_id UUID REFERENCES keywords(id), -- if predicting for specific keyword

  -- Prediction details
  prediction_date DATE NOT NULL, -- the date being predicted
  predicted_value DECIMAL(10,2) NOT NULL,
  confidence_interval_low DECIMAL(10,2),
  confidence_interval_high DECIMAL(10,2),
  confidence_score DECIMAL(3,2), -- 0.00 to 1.00

  -- Model info
  model_type VARCHAR(30) DEFAULT 'linear_regression',
  training_data_points INTEGER,

  -- Actual value (filled in later for accuracy tracking)
  actual_value DECIMAL(10,2),
  prediction_error DECIMAL(10,2),

  -- Warning if prediction is concerning
  is_warning BOOLEAN DEFAULT false,
  warning_message TEXT,
  rescue_plan JSONB, -- AI-generated action items
  /*
  {
    "actions": [
      { "priority": 1, "action": "Publish 3 posts about delivery", "impact": "high" },
      { "priority": 2, "action": "Respond to pending reviews", "impact": "medium" }
    ]
  }
  */

  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_predictions_location ON insight_predictions(location_id);
CREATE INDEX idx_predictions_date ON insight_predictions(prediction_date);
CREATE INDEX idx_predictions_warning ON insight_predictions(location_id, is_warning) WHERE is_warning = true;

-- ============================================================================
-- SECTION 5: CONVERSATIONAL AI 💬 (NEW!)
-- ============================================================================

-- AI conversation history for insights
CREATE TABLE insight_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Conversation
  user_message TEXT NOT NULL,
  ai_response TEXT NOT NULL,

  -- Context used
  data_context JSONB, -- what data the AI had access to
  functions_called JSONB, -- which function calls were made
  /*
  [
    { "name": "get_geo_grid_data", "args": { "keyword_id": "..." } },
    { "name": "compare_periods", "args": { "period1": "...", "period2": "..." } }
  ]
  */

  -- Quality tracking
  was_helpful BOOLEAN, -- user feedback
  response_time_ms INTEGER,

  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_conversations_location ON insight_conversations(location_id);
CREATE INDEX idx_conversations_user ON insight_conversations(user_id);

-- ============================================================================
-- SECTION 6: AUTOMATED REPORTS 📄 (NEW!)
-- ============================================================================

-- Scheduled report configurations
CREATE TABLE scheduled_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
  created_by UUID REFERENCES auth.users(id),

  -- Schedule
  frequency VARCHAR(20) NOT NULL CHECK (frequency IN ('weekly', 'biweekly', 'monthly')),
  day_of_week INTEGER CHECK (day_of_week BETWEEN 0 AND 6), -- for weekly
  day_of_month INTEGER CHECK (day_of_month BETWEEN 1 AND 28), -- for monthly
  send_time TIME DEFAULT '09:00:00',
  timezone VARCHAR(50) DEFAULT 'UTC',

  -- Recipients
  recipients TEXT[] NOT NULL, -- array of emails

  -- Report content
  report_name VARCHAR(255),
  include_sections JSONB NOT NULL,
  /*
  {
    "overview": true,
    "geo_grid": true,
    "rankings": true,
    "reviews": true,
    "ai_insights": true,
    "competitors": false,
    "predictions": true
  }
  */

  -- White-label branding (Agency feature)
  branding JSONB,
  /*
  {
    "logo_url": "https://...",
    "primary_color": "#FF6B00",
    "company_name": "My Agency",
    "footer_text": "Powered by My Agency"
  }
  */

  -- Status
  is_active BOOLEAN DEFAULT true,
  last_sent_at TIMESTAMP,
  next_send_at TIMESTAMP,
  send_count INTEGER DEFAULT 0,

  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_reports_location ON scheduled_reports(location_id);
CREATE INDEX idx_reports_next_send ON scheduled_reports(next_send_at) WHERE is_active = true;

-- Report history
CREATE TABLE report_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheduled_report_id UUID REFERENCES scheduled_reports(id) ON DELETE CASCADE,

  -- Report details
  report_period_start DATE NOT NULL,
  report_period_end DATE NOT NULL,

  -- Generated file
  pdf_url TEXT,
  pdf_size_bytes INTEGER,

  -- Delivery status
  sent_to TEXT[], -- actual recipients
  sent_at TIMESTAMP,
  delivery_status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'sent', 'failed', 'bounced'
  error_message TEXT,

  -- Engagement (future: tracking if opened)
  opened_at TIMESTAMP,
  opened_by TEXT,

  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_report_history_scheduled ON report_history(scheduled_report_id);

-- ============================================================================
-- SECTION 7: COMPETITOR TRACKING
-- ============================================================================

-- Competitors being tracked
CREATE TABLE competitor_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES locations(id) ON DELETE CASCADE,

  -- Competitor info
  competitor_place_id TEXT NOT NULL,
  competitor_name TEXT NOT NULL,
  competitor_address TEXT,
  competitor_category TEXT,

  -- Current stats
  current_rating DECIMAL(2,1),
  current_review_count INTEGER,

  -- Tracking settings
  track_reviews BOOLEAN DEFAULT true,
  track_rankings BOOLEAN DEFAULT true,

  -- Status
  is_active BOOLEAN DEFAULT true,
  added_at TIMESTAMP DEFAULT NOW(),
  last_checked_at TIMESTAMP,

  UNIQUE(location_id, competitor_place_id)
);

CREATE INDEX idx_competitor_location ON competitor_tracking(location_id);

-- Competitor snapshots (history)
CREATE TABLE competitor_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_id UUID REFERENCES competitor_tracking(id) ON DELETE CASCADE,

  -- Snapshot data
  rating DECIMAL(2,1),
  review_count INTEGER,
  review_count_change INTEGER, -- vs previous snapshot

  -- Recent reviews (last 5)
  recent_reviews JSONB,

  -- Ranking for tracked keywords
  rank_for_keywords JSONB,
  /*
  {
    "keyword_id_1": { "rank": 2, "in_top3": true },
    "keyword_id_2": { "rank": 8, "in_top3": false }
  }
  */

  captured_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_competitor_snapshots_tracking ON competitor_snapshots(tracking_id);
CREATE INDEX idx_competitor_snapshots_date ON competitor_snapshots(captured_at DESC);

-- ============================================================================
-- RLS POLICIES (ownership chain through locations)
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE location_performance_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE geo_grid_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE geo_grid_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE insight_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE insight_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE insight_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheduled_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE competitor_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE competitor_snapshots ENABLE ROW LEVEL SECURITY;

-- Example policy (apply similar pattern to all tables)
CREATE POLICY "Users can view own location data" ON location_performance_cache
  FOR SELECT USING (
    location_id IN (
      SELECT l.id FROM locations l
      JOIN google_accounts ga ON l.google_account_id = ga.id
      WHERE ga.user_id = auth.uid()
    )
  );

-- (Similar policies for INSERT, UPDATE, DELETE on all tables)
```

---

## 🔗 Feature 1: Correlation Engine ("The Why")

### Concept

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│  📈 Views Over Time                                    Period: Last 30 days │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│  1.4K ┤                                         ╭──────●                    │
│       │                                        ╱        │                   │
│  1.2K ┤                            📝         ╱         │                   │
│       │                            ↓     ╭───╯          │                   │
│  1.0K ┤                       ╭────●────╯               │                   │
│       │            ⭐        ╱                          │                   │
│  800  ┤            ↓    ╭───╯                           │                   │
│       │       ╭────●───╯                                │                   │
│  600  ┤──────╯                                          │                   │
│       │                                                 │                   │
│       └────┴────┴────┴────┴────┴────┴────┴────┴────┴───┴──→                │
│       Jan 1    5    10   15   20   25   30                                  │
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────────  │
│  📍 Events on this chart:                                                   │
│                                                                             │
│  ⭐ Jan 8  │ Got 5-star review from "Ahmed M."        │ Impact: +12% views │
│  📝 Jan 15 │ Published "Winter Special" post          │ Impact: +23% views │
│  🔄 Jan 22 │ Updated business hours                   │ Impact: +5% views  │
│                                                                             │
│  💡 AI Insight: Posts published on weekends show 2x more engagement.       │
│     Consider scheduling your next post for Saturday morning.                │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Technical Implementation

```typescript
// lib/services/correlation-engine.ts

export interface TimelineEvent {
  id: string;
  type: EventType;
  category: "content" | "engagement" | "ranking" | "competitor";
  date: Date;
  title: string;
  description?: string;
  impactScore?: number;
  impactMetrics?: {
    viewsChange?: number;
    actionsChange?: number;
    correlationConfidence: number;
  };
}

export type EventType =
  | "post_published"
  | "review_received"
  | "review_responded"
  | "profile_updated"
  | "photo_added"
  | "rank_change"
  | "competitor_change"
  | "grid_coverage_change";

/**
 * Automatically detect and log events from various sources
 */
export async function detectAndLogEvents(locationId: string): Promise<void> {
  // 1. Check for new posts
  const newPosts = await checkForNewPosts(locationId);

  // 2. Check for new reviews
  const newReviews = await checkForNewReviews(locationId);

  // 3. Check for profile changes
  const profileChanges = await detectProfileChanges(locationId);

  // 4. Check for significant rank changes
  const rankChanges = await detectSignificantRankChanges(locationId);

  // Log all events
  await Promise.all([
    ...newPosts.map((p) => logEvent({ ...p, type: "post_published" })),
    ...newReviews.map((r) => logEvent({ ...r, type: "review_received" })),
    ...profileChanges.map((c) => logEvent({ ...c, type: "profile_updated" })),
    ...rankChanges.map((c) => logEvent({ ...c, type: "rank_change" })),
  ]);
}

/**
 * Calculate impact scores for events using correlation analysis
 */
export async function calculateEventImpact(
  eventId: string,
  performanceData: PerformanceMetrics[],
): Promise<{ impactScore: number; metrics: ImpactMetrics }> {
  const event = await getEvent(eventId);

  // Get metrics before and after the event
  const before = getMetricsForPeriod(performanceData, event.date, -7); // 7 days before
  const after = getMetricsForPeriod(performanceData, event.date, 7); // 7 days after

  // Calculate changes
  const viewsChange = calculatePercentageChange(before.views, after.views);
  const actionsChange = calculatePercentageChange(
    before.actions,
    after.actions,
  );

  // Calculate correlation confidence (simple version)
  // Higher if: timing matches, no other events nearby, consistent pattern
  const correlationConfidence = calculateCorrelationConfidence(
    event,
    performanceData,
  );

  return {
    impactScore: Math.round(
      ((viewsChange + actionsChange) / 2) * correlationConfidence,
    ),
    metrics: {
      viewsChange,
      actionsChange,
      correlationConfidence,
    },
  };
}
```

### Recharts Integration

```typescript
// components/insights/overview/views-chart-with-events.tsx

import { LineChart, Line, XAxis, YAxis, Tooltip, ReferenceDot, ReferenceLine } from 'recharts';

interface ViewsChartProps {
  data: ChartDataPoint[];
  events: TimelineEvent[];
}

export function ViewsChartWithEvents({ data, events }: ViewsChartProps) {
  return (
    <LineChart data={data}>
      <XAxis dataKey="date" />
      <YAxis />

      <Line type="monotone" dataKey="views" stroke="#22c55e" />

      {/* Event markers */}
      {events.map(event => (
        <ReferenceDot
          key={event.id}
          x={event.date}
          y={getViewsAtDate(data, event.date)}
          r={8}
          fill={getEventColor(event.type)}
          stroke="#fff"
          strokeWidth={2}
        >
          <Tooltip content={<EventTooltip event={event} />} />
        </ReferenceDot>
      ))}

      <Tooltip content={<CustomTooltip events={events} />} />
    </LineChart>
  );
}

function getEventColor(type: EventType): string {
  const colors = {
    post_published: '#3b82f6',   // blue
    review_received: '#eab308',  // yellow
    profile_updated: '#8b5cf6',  // purple
    rank_change: '#ef4444',      // red
  };
  return colors[type] || '#6b7280';
}

function EventTooltip({ event }: { event: TimelineEvent }) {
  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-lg p-3 shadow-xl">
      <div className="flex items-center gap-2 mb-1">
        {getEventIcon(event.type)}
        <span className="font-medium text-white">{event.title}</span>
      </div>
      <p className="text-sm text-zinc-400">{event.description}</p>
      {event.impactScore && (
        <div className={cn(
          "mt-2 text-sm font-medium",
          event.impactScore > 0 ? "text-green-400" : "text-red-400"
        )}>
          Impact: {event.impactScore > 0 ? '+' : ''}{event.impactScore}%
        </div>
      )}
    </div>
  );
}
```

---

## 🔮 Feature 2: Predictive Analytics ("The Future")

### Concept

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  🔮 Performance Forecast                                          [30 days]│
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│  Calls ┤                                                                    │
│        │                                                                    │
│   120  ┤                                    ╭─ ─ ─ ─ ─●  📈 Predicted: 118 │
│        │                               ╭───╯        ↗    (+18% vs current) │
│   100  ┤                          ╭───●            ╱                        │
│        │                         ╱    │    ┌─────────┐                      │
│    80  ┤                    ╭───╯     │    │Confidence│                     │
│        │               ╭───╯          │    │  ±12     │                     │
│    60  ┤          ╭───╯               │    └─────────┘                      │
│        │     ╭───╯                    │                                     │
│    40  ┤────╯                         │                                     │
│        │                              │                                     │
│        └──────────────────────────────┼─────────────────→                   │
│        Oct    Nov    Dec    Jan      [Feb - Forecast]                       │
│                                                                             │
│        ─── Actual Data    ─ ─ Prediction    ░░░ Confidence Interval         │
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│  📊 Predictions Summary:                                                    │
│  ┌────────────┬─────────┬───────────┬────────────┐                         │
│  │ Metric     │ Current │ Predicted │ Trend      │                         │
│  ├────────────┼─────────┼───────────┼────────────┤                         │
│  │ Views      │ 1,234   │ 1,456     │ ↑ +18%     │                         │
│  │ Calls      │ 89      │ 118       │ ↑ +33%     │                         │
│  │ Directions │ 45      │ 52        │ ↑ +16%     │                         │
│  │ "pizza" ⚠️ │ #4      │ #7        │ ↓ -3 pos   │                         │
│  └────────────┴─────────┴───────────┴────────────┘                         │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│  ⚠️ WARNING: Keyword "pizza delivery" Predicted to Decline                  │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│  Current Position: #4  →  Predicted Position: #7 (by Feb 15)                │
│  Confidence: 78%                                                            │
│                                                                             │
│  📉 Contributing Factors:                                                   │
│  • Competitor "Pizza House" gained 15 reviews this month                    │
│  • You haven't posted about delivery in 3 weeks                             │
│  • Geo-Grid coverage dropped 8% in North area                               │
│                                                                             │
│  🛟 AI Rescue Plan:                                                         │
│  ┌─────────────────────────────────────────────────────────────────────────┐│
│  │ 1. [High Priority] Publish 2-3 posts mentioning "pizza delivery"        ││
│  │    → Expected impact: +2 positions                                      ││
│  │                                                                          ││
│  │ 2. [Medium Priority] Respond to 5 pending reviews                       ││
│  │    → Expected impact: +1 position                                       ││
│  │                                                                          ││
│  │ 3. [Medium Priority] Add "fast delivery" to business description       ││
│  │    → Expected impact: +1 position                                       ││
│  └─────────────────────────────────────────────────────────────────────────┘│
│                                                                             │
│  [Create Post Now]  [View Competitor]  [Edit Description]  [Dismiss]        │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Technical Implementation

```typescript
// lib/ai/predictive-analytics.ts

import * as tf from "@tensorflow/tfjs";

export interface Prediction {
  metric: string;
  currentValue: number;
  predictedValue: number;
  predictionDate: Date;
  confidence: number;
  confidenceInterval: [number, number];
  trend: "up" | "down" | "stable";
  trendPercentage: number;
  isWarning: boolean;
  warningMessage?: string;
  rescuePlan?: RescueAction[];
}

export interface RescueAction {
  priority: "high" | "medium" | "low";
  action: string;
  expectedImpact: string;
  actionType:
    | "create_post"
    | "respond_review"
    | "update_profile"
    | "check_competitor";
  actionLink?: string;
}

/**
 * Simple Linear Regression for prediction
 */
export function linearRegression(data: { x: number; y: number }[]): {
  slope: number;
  intercept: number;
  r2: number;
} {
  const n = data.length;
  const sumX = data.reduce((acc, p) => acc + p.x, 0);
  const sumY = data.reduce((acc, p) => acc + p.y, 0);
  const sumXY = data.reduce((acc, p) => acc + p.x * p.y, 0);
  const sumX2 = data.reduce((acc, p) => acc + p.x * p.x, 0);
  const sumY2 = data.reduce((acc, p) => acc + p.y * p.y, 0);

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  // R-squared for confidence
  const yMean = sumY / n;
  const ssTotal = data.reduce((acc, p) => acc + Math.pow(p.y - yMean, 2), 0);
  const ssResidual = data.reduce(
    (acc, p) => acc + Math.pow(p.y - (slope * p.x + intercept), 2),
    0,
  );
  const r2 = 1 - ssResidual / ssTotal;

  return { slope, intercept, r2 };
}

/**
 * Generate predictions for a metric
 */
export async function generatePrediction(
  historicalData: MetricDataPoint[],
  metric: string,
  daysAhead: number = 30,
): Promise<Prediction> {
  // Prepare data for regression
  const data = historicalData.map((point, index) => ({
    x: index,
    y: point.value,
  }));

  const { slope, intercept, r2 } = linearRegression(data);

  // Predict future value
  const futureX = data.length + daysAhead;
  const predictedValue = slope * futureX + intercept;

  // Calculate confidence interval (simplified)
  const stdError = calculateStandardError(data, slope, intercept);
  const confidenceInterval: [number, number] = [
    predictedValue - 1.96 * stdError,
    predictedValue + 1.96 * stdError,
  ];

  // Determine trend
  const currentValue = historicalData[historicalData.length - 1].value;
  const trendPercentage =
    ((predictedValue - currentValue) / currentValue) * 100;
  const trend =
    trendPercentage > 5 ? "up" : trendPercentage < -5 ? "down" : "stable";

  // Check if warning needed
  const isWarning = trend === "down" && Math.abs(trendPercentage) > 10;

  let rescuePlan: RescueAction[] | undefined;
  if (isWarning) {
    rescuePlan = await generateRescuePlan(
      metric,
      trendPercentage,
      historicalData,
    );
  }

  return {
    metric,
    currentValue,
    predictedValue: Math.round(predictedValue),
    predictionDate: addDays(new Date(), daysAhead),
    confidence: r2,
    confidenceInterval,
    trend,
    trendPercentage: Math.round(trendPercentage),
    isWarning,
    warningMessage: isWarning
      ? generateWarningMessage(metric, trendPercentage)
      : undefined,
    rescuePlan,
  };
}

/**
 * AI-generated rescue plan using Gemini
 */
async function generateRescuePlan(
  metric: string,
  decline: number,
  context: MetricDataPoint[],
): Promise<RescueAction[]> {
  const prompt = `
    A business is seeing a ${Math.abs(decline)}% predicted decline in ${metric}.
    
    Generate 3 actionable recommendations to reverse this trend.
    Each action should have:
    - priority (high/medium/low)
    - specific action to take
    - expected impact
    
    Focus on Local SEO best practices for Google Business Profile.
  `;

  const response = await generateWithGemini(prompt, { format: "json" });
  return response.actions;
}
```

---

## 💬 Feature 3: Conversational AI ("Ask Your Data")

### Concept

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  💬 Ask AI About Your Performance                                           │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────────┐│
│  │ 🔍 "لماذا انخفض ترتيبي في كلمة pizza الأسبوع الماضي؟"           [Ask] ││
│  └─────────────────────────────────────────────────────────────────────────┘│
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│  🤖 AI Analysis:                                                            │
│  ┌─────────────────────────────────────────────────────────────────────────┐│
│  │ بناءً على تحليل بياناتك، انخفض ترتيبك لكلمة "pizza" من المركز #3      ││
│  │ إلى المركز #6 خلال الأسبوع الماضي. إليك الأسباب المحتملة:             ││
│  │                                                                          ││
│  │ 📊 **تحليل البيانات:**                                                   ││
│  │                                                                          ││
│  │ 1. **نشاط المنافسين:**                                                  ││
│  │    • "Pizza House" نشر 5 منشورات وحصل على 12 تقييم جديد               ││
│  │    • "Domino's" حدّث وصف نشاطه وأضاف 8 صور جديدة                       ││
│  │                                                                          ││
│  │ 2. **انخفاض التغطية الجغرافية:**                                        ││
│  │    • Geo-Grid Coverage: 72% → 58% (-14%)                                ││
│  │    • المنطقة الأضعف: الشمال الشرقي (4 من 9 نقاط خارج Top 10)          ││
│  │                                                                          ││
│  │ 3. **قلة النشاط:**                                                       ││
│  │    • آخر منشور: منذ 21 يوم                                              ││
│  │    • 3 تقييمات بدون رد                                                  ││
│  │                                                                          ││
│  │ ─────────────────────────────────────────────────────────────────────── ││
│  │                                                                          ││
│  │ 💡 **التوصيات:**                                                         ││
│  │                                                                          ││
│  │ ┌──────────────────────────────────────────────────────────────────────┐││
│  │ │ 1. انشر 2-3 منشورات تذكر "pizza" هذا الأسبوع                        │││
│  │ │    [إنشاء منشور الآن]                                                │││
│  │ └──────────────────────────────────────────────────────────────────────┘││
│  │ ┌──────────────────────────────────────────────────────────────────────┐││
│  │ │ 2. رد على التقييمات الـ 3 المعلقة                                    │││
│  │ │    [عرض التقييمات]                                                   │││
│  │ └──────────────────────────────────────────────────────────────────────┘││
│  │ ┌──────────────────────────────────────────────────────────────────────┐││
│  │ │ 3. راجع تغطيتك في المنطقة الشمالية الشرقية                          │││
│  │ │    [فتح Geo-Grid Map]                                                │││
│  │ └──────────────────────────────────────────────────────────────────────┘││
│  └─────────────────────────────────────────────────────────────────────────┘│
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────────  │
│  Quick Questions:                                                           │
│  [قارن أدائي بالشهر الماضي] [ما أفضل يوم للنشر؟] [من أقوى منافسيي؟]      │
│  [أين أنا ضعيف جغرافياً؟] [كم تقييم أحتاج لأتجاوز المنافس؟]               │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Technical Implementation

```typescript
// lib/ai/conversational-insights.ts

import {
  GoogleGenerativeAI,
  FunctionDeclarationSchemaType,
} from "@google/generative-ai";

// Define available functions for the AI
const insightsFunctions = [
  {
    name: "get_performance_data",
    description:
      "Get performance metrics (views, actions, searches) for a date range",
    parameters: {
      type: FunctionDeclarationSchemaType.OBJECT,
      properties: {
        startDate: { type: FunctionDeclarationSchemaType.STRING },
        endDate: { type: FunctionDeclarationSchemaType.STRING },
        metrics: {
          type: FunctionDeclarationSchemaType.ARRAY,
          items: { type: FunctionDeclarationSchemaType.STRING },
        },
      },
      required: ["startDate", "endDate"],
    },
  },
  {
    name: "get_keyword_ranking",
    description: "Get current and historical ranking for a keyword",
    parameters: {
      type: FunctionDeclarationSchemaType.OBJECT,
      properties: {
        keyword: { type: FunctionDeclarationSchemaType.STRING },
        includeTrend: { type: FunctionDeclarationSchemaType.BOOLEAN },
      },
      required: ["keyword"],
    },
  },
  {
    name: "get_geo_grid_data",
    description: "Get geo-grid coverage data for a keyword",
    parameters: {
      type: FunctionDeclarationSchemaType.OBJECT,
      properties: {
        keywordId: { type: FunctionDeclarationSchemaType.STRING },
        compareWithPrevious: { type: FunctionDeclarationSchemaType.BOOLEAN },
      },
      required: ["keywordId"],
    },
  },
  {
    name: "get_competitor_data",
    description: "Get data about tracked competitors",
    parameters: {
      type: FunctionDeclarationSchemaType.OBJECT,
      properties: {
        competitorId: { type: FunctionDeclarationSchemaType.STRING },
        includeReviews: { type: FunctionDeclarationSchemaType.BOOLEAN },
        includeRankings: { type: FunctionDeclarationSchemaType.BOOLEAN },
      },
    },
  },
  {
    name: "compare_periods",
    description: "Compare performance between two time periods",
    parameters: {
      type: FunctionDeclarationSchemaType.OBJECT,
      properties: {
        period1Start: { type: FunctionDeclarationSchemaType.STRING },
        period1End: { type: FunctionDeclarationSchemaType.STRING },
        period2Start: { type: FunctionDeclarationSchemaType.STRING },
        period2End: { type: FunctionDeclarationSchemaType.STRING },
      },
      required: ["period1Start", "period1End", "period2Start", "period2End"],
    },
  },
  {
    name: "get_timeline_events",
    description:
      "Get timeline events (posts, reviews, changes) for a date range",
    parameters: {
      type: FunctionDeclarationSchemaType.OBJECT,
      properties: {
        startDate: { type: FunctionDeclarationSchemaType.STRING },
        endDate: { type: FunctionDeclarationSchemaType.STRING },
        eventTypes: {
          type: FunctionDeclarationSchemaType.ARRAY,
          items: { type: FunctionDeclarationSchemaType.STRING },
        },
      },
      required: ["startDate", "endDate"],
    },
  },
];

// Function implementations
const functionHandlers: Record<
  string,
  (args: any, context: InsightsContext) => Promise<any>
> = {
  get_performance_data: async (args, ctx) => {
    return await fetchPerformanceMetrics(
      ctx.locationId,
      args.startDate,
      args.endDate,
      args.metrics,
    );
  },
  get_keyword_ranking: async (args, ctx) => {
    return await getKeywordRankingData(
      ctx.locationId,
      args.keyword,
      args.includeTrend,
    );
  },
  get_geo_grid_data: async (args, ctx) => {
    return await getGeoGridResults(args.keywordId, args.compareWithPrevious);
  },
  get_competitor_data: async (args, ctx) => {
    return await getCompetitorData(ctx.locationId, args);
  },
  compare_periods: async (args, ctx) => {
    return await comparePerformancePeriods(ctx.locationId, args);
  },
  get_timeline_events: async (args, ctx) => {
    return await getTimelineEvents(
      ctx.locationId,
      args.startDate,
      args.endDate,
      args.eventTypes,
    );
  },
};

/**
 * Process a conversational query about insights
 */
export async function askInsightsAI(
  question: string,
  context: InsightsContext,
): Promise<AIResponse> {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

  const model = genAI.getGenerativeModel({
    model: "gemini-1.5-pro",
    tools: [{ functionDeclarations: insightsFunctions }],
    systemInstruction: `
      You are an AI assistant specialized in Local SEO and Google Business Profile analytics.
      You have access to the business's performance data, keyword rankings, geo-grid coverage,
      competitor information, and timeline events.
      
      When answering questions:
      1. Always use the available functions to get real data
      2. Provide specific numbers and insights
      3. Suggest actionable recommendations
      4. Be concise but thorough
      5. Support both English and Arabic
      
      Current business: ${context.businessName}
      Location: ${context.locationAddress}
    `,
  });

  const chat = model.startChat();
  let response = await chat.sendMessage(question);

  // Handle function calls
  while (
    response.candidates?.[0]?.content?.parts?.some((p) => p.functionCall)
  ) {
    const functionCalls = response.candidates[0].content.parts
      .filter((p) => p.functionCall)
      .map((p) => p.functionCall!);

    const functionResponses = await Promise.all(
      functionCalls.map(async (call) => {
        const handler = functionHandlers[call.name];
        if (!handler) {
          return { name: call.name, response: { error: "Unknown function" } };
        }
        const result = await handler(call.args, context);
        return { name: call.name, response: result };
      }),
    );

    response = await chat.sendMessage(
      functionResponses.map((fr) => ({
        functionResponse: { name: fr.name, response: fr.response },
      })),
    );
  }

  const textResponse = response.candidates?.[0]?.content?.parts
    ?.filter((p) => p.text)
    ?.map((p) => p.text)
    ?.join("\n");

  return {
    text: textResponse || "Unable to generate response",
    functionsUsed: functionCalls?.map((c) => c.name) || [],
    suggestions: generateQuickQuestions(question, context),
  };
}

/**
 * Generate quick follow-up questions based on context
 */
function generateQuickQuestions(
  question: string,
  context: InsightsContext,
): string[] {
  // Smart suggestions based on the question topic
  if (question.includes("ترتيب") || question.includes("rank")) {
    return [
      "ما هي تغطيتي الجغرافية لهذه الكلمة؟",
      "من المنافس الأقوى في هذه الكلمة؟",
      "كيف أحسن ترتيبي؟",
    ];
  }

  if (question.includes("منافس") || question.includes("competitor")) {
    return ["كم تقييم يحصل عليه شهرياً؟", "ما نقاط ضعفه؟", "كيف أتفوق عليه؟"];
  }

  // Default suggestions
  return [
    "قارن أدائي بالشهر الماضي",
    "ما أفضل يوم للنشر؟",
    "أين أنا ضعيف جغرافياً؟",
  ];
}
```

### UI Component

```typescript
// components/insights/ask-ai/ask-ai-panel.tsx

'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Send, Loader2 } from 'lucide-react';
import { askInsightsAI } from '@/lib/ai/conversational-insights';
import { cn } from '@/lib/utils';

interface AskAIPanelProps {
  locationId: string;
  businessName: string;
}

export function AskAIPanel({ locationId, businessName }: AskAIPanelProps) {
  const [question, setQuestion] = useState('');
  const [response, setResponse] = useState<AIResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const quickQuestions = [
    'قارن أدائي بالشهر الماضي',
    'ما أفضل يوم للنشر؟',
    'من أقوى منافسيي؟',
    'أين أنا ضعيف جغرافياً؟',
  ];

  const handleAsk = async () => {
    if (!question.trim() || isLoading) return;

    setIsLoading(true);
    try {
      const result = await askInsightsAI(question, {
        locationId,
        businessName,
      });
      setResponse(result);
    } catch (error) {
      console.error('AI Error:', error);
      setResponse({
        text: 'عذراً، حدث خطأ. يرجى المحاولة مرة أخرى.',
        functionsUsed: [],
        suggestions: [],
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-zinc-900/50 p-4">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <div className="p-2 rounded-lg bg-primary/20">
          <Sparkles className="h-4 w-4 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold text-white">اسأل الذكاء الاصطناعي</h3>
          <p className="text-xs text-zinc-500">احصل على تحليلات فورية لبياناتك</p>
        </div>
      </div>

      {/* Input */}
      <div className="relative mb-4">
        <input
          ref={inputRef}
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
          placeholder="مثال: لماذا انخفض ترتيبي الأسبوع الماضي؟"
          className="w-full h-12 bg-zinc-800 border border-zinc-700 rounded-lg px-4 pr-12 text-white placeholder:text-zinc-500 focus:border-primary focus:ring-1 focus:ring-primary"
          dir="rtl"
        />
        <button
          onClick={handleAsk}
          disabled={isLoading || !question.trim()}
          className={cn(
            "absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-lg transition-colors",
            isLoading || !question.trim()
              ? "text-zinc-600"
              : "text-primary hover:bg-primary/20"
          )}
        >
          {isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Send className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Quick Questions */}
      {!response && (
        <div className="flex flex-wrap gap-2 mb-4">
          {quickQuestions.map((q) => (
            <button
              key={q}
              onClick={() => {
                setQuestion(q);
                inputRef.current?.focus();
              }}
              className="px-3 py-1.5 text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-full transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Response */}
      <AnimatePresence mode="wait">
        {response && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700"
          >
            <div
              className="prose prose-invert prose-sm max-w-none"
              dangerouslySetInnerHTML={{ __html: formatAIResponse(response.text) }}
            />

            {/* Follow-up suggestions */}
            {response.suggestions.length > 0 && (
              <div className="mt-4 pt-4 border-t border-zinc-700">
                <p className="text-xs text-zinc-500 mb-2">أسئلة متابعة:</p>
                <div className="flex flex-wrap gap-2">
                  {response.suggestions.map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        setQuestion(s);
                        setResponse(null);
                        handleAsk();
                      }}
                      className="px-3 py-1.5 text-xs bg-primary/20 hover:bg-primary/30 text-primary rounded-full transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
```

---

## 📄 Feature 4: Automated White-Label Reports

### Concept

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  📄 Automated Reports                                          [Pro Feature]│
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────────┐│
│  │  📊 Monthly Performance Report                              [Active] ✓  ││
│  │  ─────────────────────────────────────────────────────────────────────  ││
│  │                                                                          ││
│  │  Schedule:                                                               ││
│  │  ┌─────────────────┐  ┌──────────────────┐  ┌─────────────────────────┐ ││
│  │  │ Frequency       │  │ Day              │  │ Time                    │ ││
│  │  │ [Monthly    ▼]  │  │ [1st of month ▼] │  │ [09:00 AM ▼]           │ ││
│  │  └─────────────────┘  └──────────────────┘  └─────────────────────────┘ ││
│  │                                                                          ││
│  │  Recipients:                                                             ││
│  │  ┌─────────────────────────────────────────────────────────────────────┐││
│  │  │ ahmed@business.com                                              [×] │││
│  │  │ team@agency.com                                                 [×] │││
│  │  │ [+ Add recipient]                                                   │││
│  │  └─────────────────────────────────────────────────────────────────────┘││
│  │                                                                          ││
│  │  Sections to Include:                                                    ││
│  │  ┌─────────────────────────────────────────────────────────────────────┐││
│  │  │ ☑️ Executive Summary        ☑️ Geo-Grid Coverage Map               │││
│  │  │ ☑️ Performance Overview     ☑️ Keyword Rankings                    │││
│  │  │ ☑️ Views & Actions Charts   ☑️ Review Summary                      │││
│  │  │ ☑️ AI Insights              ☐ Competitor Comparison                │││
│  │  │ ☑️ Predictions & Warnings   ☐ Full Data Tables                     │││
│  │  └─────────────────────────────────────────────────────────────────────┘││
│  │                                                                          ││
│  │  ─────────────────────────────────────────────────────────────────────  ││
│  │                                                                          ││
│  │  White-Label Branding: [Agency Plan]                                     ││
│  │  ┌─────────────────────────────────────────────────────────────────────┐││
│  │  │ Logo:    [📷 Upload Logo]     Current: agency-logo.png              │││
│  │  │ Color:   [🎨 #FF6B00    ]     ████████                              │││
│  │  │ Company: [My Agency     ]                                           │││
│  │  │ Footer:  [Powered by My Agency - www.myagency.com              ]    │││
│  │  └─────────────────────────────────────────────────────────────────────┘││
│  │                                                                          ││
│  │  ─────────────────────────────────────────────────────────────────────  ││
│  │                                                                          ││
│  │  [👁️ Preview PDF]              [💾 Save Schedule]    [📧 Send Now]      ││
│  │                                                                          ││
│  └─────────────────────────────────────────────────────────────────────────┘│
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│  📬 Report History:                                                         │
│  ┌─────────────────────────────────────────────────────────────────────────┐│
│  │ Date        │ Period           │ Recipients      │ Status   │ Actions  ││
│  ├─────────────┼──────────────────┼─────────────────┼──────────┼──────────┤│
│  │ Jan 1, 2026 │ Dec 1-31, 2025   │ 2 recipients    │ ✓ Sent   │ [📥][👁️]││
│  │ Dec 1, 2025 │ Nov 1-30, 2025   │ 2 recipients    │ ✓ Opened │ [📥][👁️]││
│  │ Nov 1, 2025 │ Oct 1-31, 2025   │ 2 recipients    │ ✓ Sent   │ [📥][👁️]││
│  └─────────────────────────────────────────────────────────────────────────┘│
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### PDF Report Sample Layout

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │  [AGENCY LOGO]              Monthly Performance Report                │  │
│  │                             December 2025                             │  │
│  │                                                                       │  │
│  │                             Pizza Palace                              │  │
│  │                             Dubai Marina, UAE                         │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
│  ═══════════════════════════════════════════════════════════════════════   │
│                                                                             │
│  📊 EXECUTIVE SUMMARY                                                       │
│  ───────────────────────────────────────────────────────────────────────   │
│                                                                             │
│  This month showed strong performance with 23% increase in profile views   │
│  and 18% more customer actions compared to November.                       │
│                                                                             │
│  Key Highlights:                                                            │
│  ✓ Profile views reached 1,456 (↑23%)                                      │
│  ✓ Phone calls increased to 89 (↑18%)                                      │
│  ✓ Keyword "pizza dubai" now ranking #2 (↑2 positions)                     │
│  ⚠️ Geo-coverage dropped 5% in North area - needs attention                │
│                                                                             │
│  ═══════════════════════════════════════════════════════════════════════   │
│                                                                             │
│  📈 PERFORMANCE OVERVIEW                                                    │
│  ───────────────────────────────────────────────────────────────────────   │
│                                                                             │
│  ┌──────────────┬──────────────┬──────────────┬──────────────┐            │
│  │ Total Views  │ Search Views │ Customer Acts│ Avg Rating   │            │
│  │    1,456     │     567      │      89      │     4.5⭐    │            │
│  │   ↑ +23%     │    ↓ -5%     │    ↑ +18%    │    ↑ +0.1    │            │
│  └──────────────┴──────────────┴──────────────┴──────────────┘            │
│                                                                             │
│  [====== Views Over Time Chart ======]                                      │
│                                                                             │
│  ═══════════════════════════════════════════════════════════════════════   │
│                                                                             │
│  🗺️ GEO-GRID COVERAGE: "pizza dubai"                                       │
│  ───────────────────────────────────────────────────────────────────────   │
│                                                                             │
│  Coverage Score: 72/100                                                     │
│  Average Position: #4.2                                                     │
│  Top 3 Coverage: 44%                                                        │
│                                                                             │
│  [====== Geo-Grid Heatmap ======]                                           │
│                                                                             │
│  Strong Areas: Downtown, Marina                                             │
│  Weak Areas: JLT, Internet City (needs attention)                          │
│                                                                             │
│  ═══════════════════════════════════════════════════════════════════════   │
│                                                                             │
│  🤖 AI RECOMMENDATIONS                                                      │
│  ───────────────────────────────────────────────────────────────────────   │
│                                                                             │
│  1. [High Priority] Post more content about delivery - expected +15% views │
│  2. [Medium] Respond to 3 pending reviews - improves engagement            │
│  3. [Medium] Add photos of new menu items - boosts discovery               │
│                                                                             │
│  ───────────────────────────────────────────────────────────────────────   │
│                                                                             │
│  Report generated by [Agency Name]                                          │
│  www.agency.com | support@agency.com                                        │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Technical Implementation

```typescript
// lib/services/report-generator.ts

import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";

export interface ReportConfig {
  locationId: string;
  periodStart: Date;
  periodEnd: Date;
  sections: ReportSections;
  branding?: WhiteLabelBranding;
  language: "en" | "ar";
}

export interface ReportSections {
  executiveSummary: boolean;
  performanceOverview: boolean;
  viewsChart: boolean;
  actionsChart: boolean;
  geoGrid: boolean;
  keywords: boolean;
  reviews: boolean;
  aiInsights: boolean;
  predictions: boolean;
  competitors: boolean;
}

export interface WhiteLabelBranding {
  logoUrl?: string;
  primaryColor: string;
  companyName: string;
  footerText: string;
}

/**
 * Generate PDF report
 */
export async function generateReport(config: ReportConfig): Promise<Buffer> {
  // 1. Fetch all required data
  const [
    performanceData,
    geoGridData,
    keywordData,
    reviewData,
    aiInsights,
    predictions,
  ] = await Promise.all([
    fetchPerformanceData(
      config.locationId,
      config.periodStart,
      config.periodEnd,
    ),
    config.sections.geoGrid ? fetchGeoGridData(config.locationId) : null,
    config.sections.keywords ? fetchKeywordData(config.locationId) : null,
    config.sections.reviews
      ? fetchReviewSummary(
          config.locationId,
          config.periodStart,
          config.periodEnd,
        )
      : null,
    config.sections.aiInsights ? generateAIInsights(config.locationId) : null,
    config.sections.predictions ? generatePredictions(config.locationId) : null,
  ]);

  // 2. Generate HTML template
  const html = generateReportHTML({
    config,
    performanceData,
    geoGridData,
    keywordData,
    reviewData,
    aiInsights,
    predictions,
  });

  // 3. Convert to PDF
  const pdf = await htmlToPDF(html, config.branding);

  return pdf;
}

/**
 * Schedule a report for automatic sending
 */
export async function scheduleReport(
  config: ScheduledReportConfig,
): Promise<{ id: string; nextSendAt: Date }> {
  const nextSendAt = calculateNextSendDate(
    config.frequency,
    config.dayOfWeek,
    config.dayOfMonth,
    config.sendTime,
  );

  const report = await db
    .insert(scheduledReports)
    .values({
      ...config,
      nextSendAt,
      isActive: true,
    })
    .returning();

  return {
    id: report[0].id,
    nextSendAt,
  };
}

/**
 * Send scheduled reports (called by cron job)
 */
export async function sendDueReports(): Promise<void> {
  const dueReports = await db
    .select()
    .from(scheduledReports)
    .where(
      and(
        eq(scheduledReports.isActive, true),
        lte(scheduledReports.nextSendAt, new Date()),
      ),
    );

  for (const report of dueReports) {
    try {
      // Generate PDF
      const pdf = await generateReport({
        locationId: report.locationId,
        periodStart: getPeriodStart(report.frequency),
        periodEnd: new Date(),
        sections: report.includeSections as ReportSections,
        branding: report.branding as WhiteLabelBranding,
        language: "en",
      });

      // Upload to storage
      const pdfUrl = await uploadToStorage(
        pdf,
        `reports/${report.id}/${Date.now()}.pdf`,
      );

      // Send emails
      await sendReportEmails(report.recipients, pdfUrl, report);

      // Update report status
      await db
        .update(scheduledReports)
        .set({
          lastSentAt: new Date(),
          nextSendAt: calculateNextSendDate(
            report.frequency,
            report.dayOfWeek,
            report.dayOfMonth,
            report.sendTime,
          ),
          sendCount: sql`${scheduledReports.sendCount} + 1`,
        })
        .where(eq(scheduledReports.id, report.id));

      // Log to history
      await db.insert(reportHistory).values({
        scheduledReportId: report.id,
        reportPeriodStart: getPeriodStart(report.frequency),
        reportPeriodEnd: new Date(),
        pdfUrl,
        sentTo: report.recipients,
        sentAt: new Date(),
        deliveryStatus: "sent",
      });
    } catch (error) {
      console.error(`Failed to send report ${report.id}:`, error);
      // Log failure
      await db.insert(reportHistory).values({
        scheduledReportId: report.id,
        reportPeriodStart: getPeriodStart(report.frequency),
        reportPeriodEnd: new Date(),
        deliveryStatus: "failed",
        errorMessage: error.message,
      });
    }
  }
}
```

---

## 📁 Complete File Structure (v3.0)

```
app/
├── (dashboard)/dashboard/locations/[id]/insights/
│   ├── page.tsx                          # Server Component - data fetching
│   ├── insights-client.tsx               # Main Client Component
│   ├── loading.tsx                       # Loading skeleton
│   └── _components/
│       ├── index.ts
│       │
│       ├── layout/
│       │   ├── insights-header.tsx       # Title + period + export
│       │   ├── tabs-container.tsx        # Tab navigation
│       │   └── stats-overview.tsx        # 4 stat cards
│       │
│       ├── overview/
│       │   ├── views-chart.tsx           # Views with event annotations 🔗
│       │   ├── actions-chart.tsx         # Customer actions donut
│       │   ├── searches-chart.tsx        # Search queries bar
│       │   ├── events-timeline.tsx       # Timeline of events 🔗
│       │   └── correlation-insight.tsx   # "Why" explanations 🔗
│       │
│       ├── predictions/                  # 🔮 NEW
│       │   ├── forecast-chart.tsx        # Prediction line chart
│       │   ├── predictions-summary.tsx   # Summary cards
│       │   ├── warning-alert.tsx         # Warning with rescue plan
│       │   └── rescue-plan-card.tsx      # Action items
│       │
│       ├── ask-ai/                       # 💬 NEW
│       │   ├── ask-ai-panel.tsx          # Main Q&A component
│       │   ├── quick-questions.tsx       # Suggestion buttons
│       │   └── ai-response.tsx           # Formatted response
│       │
│       ├── geo-grid/                     # ⭐ Enhanced
│       │   ├── geo-grid-map.tsx          # Interactive grid map
│       │   ├── geo-grid-setup.tsx        # Configure grid
│       │   ├── geo-grid-stats.tsx        # Coverage stats
│       │   ├── geo-grid-legend.tsx       # Color legend
│       │   ├── geo-grid-comparison.tsx   # Compare with previous
│       │   └── point-detail-sheet.tsx    # Point details
│       │
│       ├── rankings/
│       │   ├── keywords-list.tsx
│       │   ├── keyword-card.tsx
│       │   ├── add-keyword-dialog.tsx
│       │   ├── rank-history-chart.tsx
│       │   └── sparkline.tsx
│       │
│       ├── competitors/
│       │   ├── competitor-list.tsx
│       │   ├── add-competitor.tsx
│       │   ├── comparison-table.tsx
│       │   └── radar-chart.tsx
│       │
│       ├── reports/                      # 📄 NEW
│       │   ├── report-scheduler.tsx      # Schedule configuration
│       │   ├── report-preview.tsx        # PDF preview
│       │   ├── branding-settings.tsx     # White-label config
│       │   └── report-history.tsx        # Past reports list
│       │
│       └── shared/
│           ├── period-selector.tsx
│           ├── export-menu.tsx
│           └── skeletons.tsx

├── actions/
│   ├── insights/
│   │   ├── index.ts
│   │   ├── performance.ts          # Google API data
│   │   ├── geo-grid.ts             # Grid operations
│   │   ├── events.ts               # Timeline events 🔗
│   │   ├── predictions.ts          # Forecasting 🔮
│   │   └── export.ts               # Export functions
│   ├── rank-tracker.ts             # Existing
│   ├── seo-rankings.ts             # Existing
│   ├── competitors.ts              # Competitor tracking
│   └── reports.ts                  # Report scheduling 📄

├── api/
│   ├── insights/
│   │   └── ask/route.ts            # AI Q&A endpoint 💬
│   └── cron/
│       └── send-reports/route.ts   # Cron job for reports 📄

lib/
├── google/
│   ├── performance-api.ts
│   ├── oauth-refresh.ts
│   └── types/

├── seo/
│   ├── rank-service.ts
│   ├── geo-grid-service.ts
│   └── competitor-service.ts

├── ai/
│   ├── conversational-insights.ts  # 💬 AI Q&A with function calling
│   ├── predictive-analytics.ts     # 🔮 Forecasting engine
│   ├── insights-generator.ts       # AI recommendations
│   └── report-insights.ts          # AI for reports

├── services/
│   ├── insights-service.ts         # Main aggregation
│   ├── correlation-engine.ts       # 🔗 Event correlation
│   └── report-generator.ts         # 📄 PDF generation

└── cache/
    └── insights-cache.ts
```

---

## 📅 Updated Implementation Timeline

| Phase   | Feature                 | Duration | Priority    |
| ------- | ----------------------- | -------- | ----------- |
| **1.1** | Google Performance API  | 1 day    | 🔴 Critical |
| **1.2** | Data Layer + Caching    | 1 day    | 🔴 Critical |
| **1.5** | Geo-Grid System         | 2 days   | 🔴 Critical |
| **2**   | Rankings Enhancement    | 1 day    | 🟡 High     |
| **3.1** | Stats + Charts          | 1.5 days | 🔴 Critical |
| **3.2** | 🔗 Correlation Engine   | 1 day    | 🟡 High     |
| **3.3** | 🔮 Predictive Analytics | 1.5 days | 🟡 High     |
| **3.4** | 💬 Conversational AI    | 1.5 days | 🟡 High     |
| **4**   | Competitor Analysis     | 2 days   | 🟢 Medium   |
| **5**   | 📄 Automated Reports    | 2 days   | 🟢 Medium   |

### Total: ~14-15 days

---

## 💰 Final Pricing Matrix

| Feature                   | Free  | Starter | Pro     | Agency    |
| ------------------------- | ----- | ------- | ------- | --------- |
| Performance Stats         | Basic | Full    | Full    | Full      |
| Keywords                  | 1     | 5       | 20      | Unlimited |
| **Geo-Grid**              | ❌    | 3×3     | 5×5     | 7×7       |
| Grid Frequency            | -     | Weekly  | 2x/week | Daily     |
| **🔗 Correlation Engine** | ❌    | Basic   | Full    | Full      |
| **🔮 Predictions**        | ❌    | ❌      | ✅      | ✅        |
| **💬 Ask AI**             | ❌    | 5/day   | 50/day  | Unlimited |
| Competitors               | ❌    | ❌      | 5       | 20        |
| **📄 Auto Reports**       | ❌    | ❌      | Monthly | Weekly    |
| **White-Label**           | ❌    | ❌      | ❌      | ✅        |
| Export                    | ❌    | CSV     | CSV+PDF | All       |

---

## ✅ Definition of Done (v3.0)

### Core Features

- [ ] Real performance data from Google API
- [ ] Interactive charts with event annotations 🔗
- [ ] Geo-Grid tracking with visual heatmap ⭐
- [ ] Keyword tracking with history

### Intelligence Features

- [ ] **Correlation Engine** - Events linked to metrics 🔗
- [ ] **Predictive Analytics** - Forecasts with confidence 🔮
- [ ] **Warnings & Rescue Plans** - Proactive alerts 🔮
- [ ] **Conversational AI** - Ask questions about data 💬
- [ ] **Function Calling** - AI accesses real data 💬

### Automation Features

- [ ] **Scheduled Reports** - Weekly/Monthly PDFs 📄
- [ ] **White-Label Branding** - Agency customization 📄
- [ ] **Email Delivery** - Automatic sending 📄

### Non-Functional

- [ ] Page load < 2 seconds
- [ ] Multi-level caching
- [ ] Error boundaries
- [ ] Loading skeletons
- [ ] Full i18n (EN + AR)
- [ ] RTL support
- [ ] Accessibility

---

## 🚀 Next Steps

الخطة v3.0 جاهزة الآن! 🎯

**من أين نبدأ؟**

1. **Option A:** Phase 1 (Infrastructure) → الأساس
2. **Option B:** Phase 1.5 (Geo-Grid) → الميزة التنافسية
3. **Option C:** Phase 3 (UI + AI Features) → الذكاء

قلي وانطلق! 🚀

---

_Version: 3.0 - The Ultimate Plan_
_Created: January 2026_
_Philosophy: From Reporting to Business Intelligence_
