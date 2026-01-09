# NNH AI Studio - Technical Documentation

**Version**: 1.0.0-beta  
**Generated**: January 10, 2026  
**Based on**: Observable codebase analysis

## Table of Contents

1. [System Overview](#system-overview)
2. [Architecture](#architecture)
3. [Technology Stack](#technology-stack)
4. [Database Schema](#database-schema)
5. [AI & ML Pipeline](#ai--ml-pipeline)
6. [Background Job System](#background-job-system)
7. [Authentication & Security](#authentication--security)
8. [API Integrations](#api-integrations)
9. [Subscription & Billing](#subscription--billing)
10. [Testing Strategy](#testing-strategy)
11. [Deployment](#deployment)
12. [Development Workflow](#development-workflow)

---

## System Overview

**NNH AI Studio** is a production-ready SaaS platform for AI-powered Google Business Profile (GMB) management. The system provides automated review responses, sentiment analysis, autonomous business monitoring, and multi-location management capabilities.

### Core Features

- **Review Management**: Automated sync, sentiment analysis, and AI-powered response generation
- **Autonomous Agent**: 24/7 monitoring with anomaly detection and suggested actions
- **Business DNA**: AI personality configuration for consistent brand voice
- **Memory System**: Learns from user interactions to improve personalization
- **Multi-location Support**: Manage multiple business locations from single dashboard
- **Subscription Tiers**: Free, Starter ($19/mo), Growth ($49/mo), Agency (custom)

### Key Metrics

- **Database Tables**: 25+ core tables with full RLS security
- **Background Jobs**: 20+ Inngest functions for async processing
- **AI Models**: Gemini 2.0 Flash (primary), Claude Haiku 4.5 (fallback)
- **Test Coverage**: 60% lines, 70% functions (Jest + Playwright)
- **Deployment**: Railway (primary), Vercel (alternative)

---

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (Next.js 14)                    │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────┐ │
│  │   Dashboard     │  │   Auth Pages    │  │  Landing    │ │
│  │  (Protected)    │  │  (Public)       │  │   Page      │ │
│  └─────────────────┘  └─────────────────┘  └─────────────┘ │
└─────────────────────────┬───────────────────────────────────┘
                          │ API Routes
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                  Backend Services                           │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────┐ │
│  │   Google APIs   │  │   AI Services   │  │  Inngest    │ │
│  │   Integration   │  │   (Gemini)      │  │   Jobs      │ │
│  └─────────────────┘  └─────────────────┘  └─────────────┘ │
└─────────────────────────┬───────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│              Database Layer (PostgreSQL)                    │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────┐ │
│  │   Core Tables   │  │   Vector Store  │  │  RLS Policies│ │
│  │   (Drizzle)     │  │   (pgvector)    │  │  (Supabase) │ │
│  └─────────────────┘  └─────────────────┘  └─────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Application Structure

```
app/
├── (dashboard)/           # Protected dashboard routes
│   ├── dashboard/         # Main dashboard pages
│   ├── locations/         # Location management
│   ├── reviews/           # Review management
│   ├── chat/              # AI chat interface
│   └── settings/          # User settings
├── auth/                  # Authentication pages
├── api/                   # Backend API routes
│   ├── auth/              # Auth callbacks
│   ├── google/            # Google API integration
│   ├── inngest/           # Background job handler
│   └── webhooks/          # External webhooks
├── globals.css            # Global styles
├── layout.tsx             # Root layout
├── page.tsx               # Landing page
└── providers.tsx          # Global providers
```

---

## Technology Stack

### Frontend Stack

| Technology          | Version | Purpose                         |
| ------------------- | ------- | ------------------------------- |
| **Next.js**         | 14.2    | React framework with App Router |
| **React**           | 18.3    | UI library                      |
| **TypeScript**      | 5.9     | Type safety                     |
| **Tailwind CSS**    | 4.1     | Styling framework               |
| **Radix UI**        | Latest  | Accessible UI components        |
| **Framer Motion**   | Latest  | Animations                      |
| **React Hook Form** | Latest  | Form management                 |
| **Zod**             | Latest  | Schema validation               |
| **TanStack Query**  | Latest  | Data fetching/caching           |
| **Zustand**         | Latest  | State management                |
| **next-intl**       | Latest  | Internationalization (AR/EN)    |

### Backend Stack

| Technology        | Version | Purpose                      |
| ----------------- | ------- | ---------------------------- |
| **Drizzle ORM**   | Latest  | Type-safe database queries   |
| **PostgreSQL**    | 15+     | Primary database             |
| **Supabase**      | Latest  | Database hosting + Auth      |
| **Inngest**       | Latest  | Background job orchestration |
| **Vercel AI SDK** | Latest  | AI provider abstraction      |

### AI & ML Stack

| Provider      | Model              | Purpose                   |
| ------------- | ------------------ | ------------------------- |
| **Google**    | Gemini 2.0 Flash   | Primary chat model        |
| **Google**    | Text Embedding 004 | Semantic search (768-dim) |
| **Anthropic** | Claude Haiku 4.5   | Fallback/fast model       |

### External Services

| Service                         | Purpose                 |
| ------------------------------- | ----------------------- |
| **Google OAuth 2.0**            | User authentication     |
| **Google Business Profile API** | Location data sync      |
| **Google Places API**           | Business information    |
| **Google Maps API**             | Location visualization  |
| **Stripe**                      | Payment processing      |
| **Resend**                      | Email notifications     |
| **Upstash Redis**               | Rate limiting + caching |
| **Sentry**                      | Error tracking          |

---

## Database Schema

### Core Tables Overview

```sql
-- User Management
profiles                 -- User accounts with subscription tier
google_accounts         -- OAuth connections to Google

-- Business Data
locations               -- Business locations (GMB profiles)
business_dna           -- AI personality configuration
knowledge_base         -- FAQ entries with embeddings
business_memory        -- AI memory system (preferences, patterns)

-- Review System
reviews                -- Customer reviews with sentiment
review_replies         -- AI-generated responses

-- Content Management
posts                  -- Google Business Profile posts
media                  -- Business photos/videos

-- AI & Analytics
chats                  -- Chat sessions
messages               -- Chat history
agent_actions          -- Autonomous agent decisions
anomaly_detections     -- Business metric anomalies

-- Subscription & Billing
subscriptions          -- Stripe subscription data
usage_tracking         -- Feature usage metrics
```

### Key Schema Details

**Vector Storage (pgvector)**

```sql
-- 768-dimensional embeddings for semantic search
vector(768) -- Gemini text-embedding-004 dimensions
```

**Row-Level Security (RLS)**

```sql
-- Users can only access their own data
CREATE POLICY "Users can only see own profiles" ON profiles
  FOR ALL USING (auth.uid() = id);

-- Ownership chain: profiles → google_accounts → locations → data
CREATE POLICY "Users can only see own locations" ON locations
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM google_accounts ga
      WHERE ga.id = locations.account_id
      AND ga.profile_id = auth.uid()
    )
  );
```

**Subscription Tiers**

```sql
CREATE TYPE subscription_tier AS ENUM (
  'free',     -- 1 location, 10 AI responses/month
  'starter',  -- 1 location, unlimited AI responses
  'pro',      -- 3 locations, competitor tracking
  'agency'    -- Unlimited everything
);
```

---

## AI & ML Pipeline

### AI Configuration

**File**: `lib/ai/config.ts`

```typescript
export const AI_CONFIG = {
  // Primary: Gemini 2.0 Flash (ultra-fast context analysis)
  chatModel: google("gemini-2.0-flash"),

  // Fallback: Claude Haiku 4.5 (distinctive language styling)
  fastModel: anthropic("claude-haiku-4-5-20251001"),

  // Embeddings: Gemini Text Embedding 004 (768 dimensions)
  embeddingModel: google.textEmbeddingModel("text-embedding-004"),

  maxRetries: 3,
  timeout: 45000, // 45 seconds
};
```

### Review Analysis Pipeline

**File**: `lib/ai/review-analysis/index.ts`

```typescript
interface SentimentAnalysis {
  score: number; // -1 (negative) to 1 (positive)
  label: "positive" | "negative" | "neutral" | "mixed";
  confidence: number; // 0-1
  emotions: string[]; // ['frustrated', 'disappointed'] or ['happy', 'grateful']
  aspects: AspectSentiment[]; // Per-aspect sentiment
}

interface IssueCategory {
  category: string; // Primary issue category
  subcategory?: string; // More specific issue
  severity: "critical" | "major" | "minor";
  quote?: string; // Relevant quote from review
}
```

**Issue Categories**:

- **SERVICE**: slow_service, rude_staff, inattentive_staff, wrong_order
- **PRODUCT**: food_quality, portion_size, freshness, taste, temperature
- **FACILITY**: cleanliness, noise_level, parking, accessibility, ambiance
- **PRICING**: overpriced, hidden_charges, value_for_money, billing_errors
- **WAIT_TIME**: long_wait, table_wait, food_delay, checkout_delay

### Memory System

**File**: `lib/ai/memory/index.ts`

The AI memory system learns from user interactions to improve personalization:

```typescript
type MemoryType = "preference" | "decision" | "pattern" | "insight";

interface MemoryValue {
  response_style: "formal" | "casual" | "friendly";
  preferred_language: "ar" | "en" | "mixed";
  auto_approve_5star: boolean;
  emoji_preference: "always" | "sometimes" | "never";
  busy_days: string[];
  common_complaints: string[];
  successful_responses: string[];
}
```

### Graceful Fallbacks

**File**: `lib/ai/adapter.ts`

When AI providers fail, the system uses pre-written responses:

```typescript
export const GRACEFUL_FALLBACK_RESPONSES = {
  reviewReply: {
    positive: (reviewerName: string, businessName: string) =>
      `Thank you so much for your wonderful review, ${reviewerName}! We truly appreciate your kind words...`,
    negative: (reviewerName: string, businessName: string) =>
      `Dear ${reviewerName}, thank you for bringing this to our attention...`,
  },
  chat: "I apologize, but I'm experiencing technical difficulties...",
};
```

---

## Background Job System

### Inngest Architecture

**File**: `lib/inngest/client.ts`

The system uses Inngest for reliable background job processing with strict type safety:

```typescript
const eventSchemas = new EventSchemas().fromRecord<{
  "app/cron.sync_all": { data: Record<string, never> };
  "app/sync.account_locations": { data: { accountId: string } };
  "app/sync.location_reviews": {
    data: { locationId: string; accountId: string };
  };
  "app/review.analyze": { data: { reviewId: string; locationId: string } };
  "app/autonomous.check_location": { data: { locationId: string } };
}>();
```

### Job Flow Architecture

```
CRON Scheduler (Every hour)
├── app/cron.sync_all
└── Fans out to active users
    ├── app/sync.all (per user)
    └── Fans out to user's accounts
        ├── app/sync.account_locations (per account)
        └── Fans out to locations
            ├── app/sync.location_reviews (per location)
            ├── app/sync.location_media (per location)
            └── app/review.analyze (per new review)
```

### Key Background Jobs

| Job Function              | Trigger       | Purpose                                     |
| ------------------------- | ------------- | ------------------------------------------- |
| `cronScheduler`           | Every hour    | Orchestrates automated sync for all users   |
| `syncOrchestrator`        | Manual/API    | User-triggered sync of all accounts         |
| `syncLocations`           | Fan-out       | Sync locations for specific Google account  |
| `syncReviews`             | Fan-out       | Sync reviews for specific location          |
| `analyzeReviewJob`        | New review    | Sentiment analysis and issue categorization |
| `autonomousLocationCheck` | Every 15min   | Monitor location for anomalies              |
| `batchGenerateReplies`    | Manual        | Generate AI replies for multiple reviews    |
| `processMemoryLearning`   | User feedback | Learn from positive/negative feedback       |

### Concurrency & Rate Limiting

```typescript
// Account-level sync: 2 concurrent per account
concurrency: { key: "sync-account-locations", limit: 2 }

// Location-level sync: 1 per location (prevent conflicts)
concurrency: { key: "sync-location-reviews", limit: 1 }

// Rate limiting: 10 requests per minute per account
rateLimit: { key: "google-api-account", limit: 10, duration: "1m" }
```

---

## Authentication & Security

### Authentication Flow

**File**: `middleware.ts`

```typescript
export async function middleware(request: NextRequest) {
  // Update session on every request
  const response = await updateSession(request);

  // Add pathname header for layout detection
  if (response) {
    response.headers.set("x-pathname", request.nextUrl.pathname);
  }

  return response;
}
```

**Protected Routes**: All routes except `/api/inngest`, `/api/webhooks`, static files

### Row-Level Security (RLS)

All database tables implement RLS policies ensuring users can only access their own data:

```sql
-- Example: Locations table
CREATE POLICY "Users can only see own locations" ON locations
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM google_accounts ga
      WHERE ga.id = locations.account_id
      AND ga.profile_id = auth.uid()
    )
  );
```

### Security Features

- **HTTPS Only**: Enforced in production
- **JWT Tokens**: Secure cookie storage with automatic refresh
- **CSRF Protection**: Via middleware validation
- **Rate Limiting**: Upstash Redis-based
- **Environment Validation**: Pre-deploy config validation
- **Error Tracking**: Sentry integration with source maps

---

## API Integrations

### Google APIs

**Authentication**: OAuth 2.0 with refresh token rotation

**APIs Used**:

- **Google Business Profile API**: Location sync, review management
- **Google Places API**: Business information and photos
- **Google Maps API**: Location visualization

**Rate Limiting**: 10 requests/minute per Google account

### Stripe Integration

**Subscription Management**:

- Webhook handling for subscription events
- Usage-based billing for AI responses
- Plan upgrade/downgrade flows

**Security**: Webhook signature verification

---

## Subscription & Billing

### Plan Configuration

**File**: `lib/config/subscription-plans.ts`

```typescript
export const SUBSCRIPTION_PLANS: Record<PlanId, PlanConfig> = {
  free: {
    priceMonthly: 0,
    quotas: {
      maxLocations: 1,
      maxAiResponsesPerMonth: 10,
      maxCompetitorsPerLocation: 0,
    },
    features: { ai: false, autoSync: false },
  },

  starter: {
    priceMonthly: 1900, // $19
    quotas: {
      maxLocations: 1,
      maxAiResponsesPerMonth: Infinity,
    },
    features: { ai: true, autoSync: true },
  },

  pro: {
    priceMonthly: 4900, // $49
    quotas: {
      maxLocations: 3,
      maxAiResponsesPerMonth: Infinity,
      maxCompetitorsPerLocation: 5,
    },
    features: { ai: true, autoSync: true, competitorTracking: true },
  },
};
```

### Usage Tracking

```typescript
interface UsageStats {
  locationsCount: number;
  aiResponsesThisMonth: number;
  competitorsCount: number;
  teamMembersCount: number;
  postsThisMonth: number;
}
```

---

## Testing Strategy

### Test Configuration

**Unit Tests** (`jest.config.ts`):

```typescript
const config: Config = {
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/tests/setup.ts"],
  coverageThreshold: {
    global: {
      branches: 0.3,
      functions: 0.7,
      lines: 0.6,
      statements: 0.6,
    },
  },
  testTimeout: 10000,
};
```

**E2E Tests** (`playwright.config.ts`):

```typescript
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "mobile-chrome", use: { ...devices["Pixel 5"] } },
    { name: "mobile-safari", use: { ...devices["iPhone 12"] } },
  ],
});
```

### Test Commands

```bash
npm run test              # Unit tests
npm run test:integration  # Integration tests (120s timeout)
npm run test:e2e         # E2E tests (5 browsers)
npm run test:coverage    # Coverage report
npm run test:all         # All tests
npm run test:ci          # CI pipeline tests
```

---

## Deployment

### Railway Configuration

**File**: `railway.toml`

```toml
[build]
builder = "nixpacks"

[deploy]
startCommand = "HOSTNAME=0.0.0.0 PORT=${PORT:-8080} node .next/standalone/server.js"
healthcheckPath = "/api/health"
healthcheckTimeout = 300
restartPolicyType = "on_failure"
restartPolicyMaxRetries = 3
```

### Next.js Configuration

**File**: `next.config.mjs`

```javascript
const nextConfig = {
  reactStrictMode: true,
  output: "standalone", // Docker deployment
  images: {
    unoptimized: true, // Prevents Railway permission issues
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "maps.googleapis.com" },
    ],
  },
};
```

### Environment Variables

**Required Variables**:

```bash
# Database
DATABASE_URL=postgresql://...

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://...
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Google APIs
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_GENERATIVE_AI_API_KEY=...

# AI Providers
ANTHROPIC_API_KEY=...

# Stripe
STRIPE_SECRET_KEY=sk_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Inngest
INNGEST_EVENT_KEY=...
INNGEST_SIGNING_KEY=...

# Monitoring
SENTRY_DSN=https://...
```

### Build Process

1. **Validate Config**: `scripts/validate-config.ts`
2. **Build Next.js**: `next build`
3. **Generate Source Maps**: Sentry integration
4. **Deploy Standalone**: Railway nixpacks

---

## Development Workflow

### Local Development

```bash
# Start development server
npm run dev              # Next.js on port 5050

# Start with background jobs
npm run dev:full         # Next.js + Inngest concurrently

# Background jobs only
npm run inngest          # Inngest CLI on port 9288
```

### Code Quality

```bash
# Linting & Type Checking
npm run lint             # ESLint
npm run type-check       # TypeScript
npm run validate:system  # Lint + type-check + tests

# Pre-deployment
npm run audit            # Security audit
npm run validate:config  # Environment validation
```

### Database Management

```bash
# Schema Updates
npm run db:update-docs   # Update schema documentation

# Migrations
npx drizzle-kit generate # Generate migration files
npx drizzle-kit migrate  # Apply migrations
```

### Internationalization

- **Languages**: Arabic (RTL), English (LTR)
- **Library**: next-intl
- **Detection**: Automatic locale detection
- **Routing**: Locale-specific routes

---

## Performance Optimizations

### Database Optimizations

```typescript
// Connection pooling with environment-specific settings
const client = postgres(connectionString, {
  prepare: !isTransactionMode,
  max: process.env.DB_MAX_CONNECTIONS
    ? parseInt(process.env.DB_MAX_CONNECTIONS)
    : 20,
  idle_timeout: 20,
  connect_timeout: 10,
});
```

### React Query Configuration

```typescript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes
      retry: 1,
      refetchOnWindowFocus: process.env.NODE_ENV === "production",
    },
  },
});
```

### Image Optimization

```javascript
// Prevent Railway permission issues
images: {
  unoptimized: true,
  remotePatterns: [
    { protocol: "https", hostname: "lh3.googleusercontent.com" },
    { protocol: "https", hostname: "maps.googleapis.com" },
  ],
}
```

---

## Monitoring & Observability

### Error Tracking

- **Sentry**: Full error tracking with source maps
- **Health Check**: `/api/health` endpoint
- **Uptime Monitoring**: Railway health checks

### Analytics

- **Vercel Analytics**: Page views and performance
- **Vercel Speed Insights**: Core Web Vitals
- **Custom Metrics**: Usage tracking in database

### Logging

- **Structured Logging**: JSON format for production
- **Log Levels**: Error, warn, info, debug
- **Context**: Request IDs, user IDs, location IDs

---

## Security Considerations

### Data Protection

- **Encryption**: All data encrypted at rest (Supabase)
- **TLS**: HTTPS enforced for all connections
- **API Keys**: Secure environment variable storage
- **Secrets Rotation**: Regular key rotation procedures

### Compliance

- **GDPR**: User data deletion capabilities
- **Data Retention**: Configurable retention policies
- **Audit Logs**: All user actions logged
- **Privacy**: No PII in logs or error tracking

---

## Scalability Architecture

### Horizontal Scaling

- **Serverless Functions**: Auto-scaling API routes
- **Database**: Connection pooling with configurable limits
- **Background Jobs**: Inngest handles job distribution
- **CDN**: Static assets served via Vercel/Railway CDN

### Performance Targets

- **API Response Time**: < 200ms (95th percentile)
- **Page Load Time**: < 2s (First Contentful Paint)
- **Background Job Processing**: < 30s per job
- **Database Query Time**: < 100ms (95th percentile)

---

## Future Roadmap

### Phase 3: Autonomous Agent (Current)

- ✅ 24/7 monitoring and anomaly detection
- ✅ Suggested actions with approval workflow
- 🔄 Learning from user decisions

### Phase 4: Predictive Intelligence

- 📋 Predictive analytics for business metrics
- 📋 Seasonal trend analysis
- 📋 Proactive recommendations

### Phase 5: Competitive Intelligence

- 📋 Competitor monitoring and analysis
- 📋 Market positioning insights
- 📋 Competitive benchmarking

### Phase 6: Advanced Automation

- 📋 Multi-channel marketing automation
- 📋 Advanced workflow builder
- 📋 Custom integrations API

---

**Legend**: ✅ Complete | 🔄 In Progress | 📋 Planned

---

_This documentation is generated from observable code analysis and reflects the current state of the NNH AI Studio codebase as of January 10, 2026._
