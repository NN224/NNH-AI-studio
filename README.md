# 🚀 NNH AI Studio

[![Version](https://img.shields.io/badge/version-1.1.0--beta-blue.svg)](https://github.com/NN224/nnh-ai-studio)
[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue)](https://www.typescriptlang.org)
[![License](https://img.shields.io/badge/license-Private-red.svg)](LICENSE)

> Professional AI-powered Google Business Profile Management Platform

**NNH AI Studio** is a B2B SaaS platform that helps businesses manage their Google Business Profile using advanced AI. Automate review responses, gain actionable insights, and optimize your local SEO—all in one place.

🌐 **Live:** [www.nnh.ae](https://www.nnh.ae)

---

## ✨ Key Features

### 🤖 AI-Powered Review Management

- **Automatic Review Replies** - AI-generated responses matching your brand voice
- **Sentiment Analysis** - Understand customer emotions and trends
- **Multi-language Support** - English and Arabic with context-aware translations

### 📊 Business Intelligence

- **Performance Dashboard** - Real-time metrics and KPIs
- **Daily AI Briefings** - Automated insights delivered every 8 hours
- **Trend Analysis** - Identify patterns in customer behavior
- **Competitor Tracking** - Monitor and compare with competitors

### 🧬 Business DNA

- **Brand Voice Profiling** - AI learns your unique business personality
- **Contextual Learning** - Improves response quality over time
- **Smart Memory System** - Remembers customer interactions and preferences

### 🔄 Automation & Sync

- **Real-time Sync** - Keep Google Business Profile data up-to-date
- **Background Jobs** - Powered by Inngest for reliable task execution
- **Scheduled Reports** - Automatic performance summaries

### 🎯 Local SEO Tools

- **Rank Tracking** - Monitor local search positions
- **Geo-Grid Analysis** - Track performance across geographic regions
- **Keyword Insights** - Discover what customers search for

---

## 🛠️ Tech Stack

### Frontend

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript 5.9 (Strict Mode)
- **UI Components:** Shadcn/ui + Radix UI
- **Styling:** Tailwind CSS 4.1
- **State Management:** React Query + Zustand
- **Internationalization:** next-intl (English + Arabic)

### Backend

- **Database:** PostgreSQL 15+ (Supabase)
- **ORM:** Drizzle with Row-Level Security (RLS)
- **Authentication:** Supabase Auth
- **Background Jobs:** Inngest v3
- **API Integration:** Google Business Profile API

### AI & Analytics

- **Primary AI:** Google Gemini 2.0 Flash
- **Fallback AI:** Anthropic Claude Haiku 4.5
- **Embeddings:** Google Text Embedding 004 (768 dimensions)
- **Monitoring:** Sentry (Error Tracking)
- **Analytics:** Vercel Analytics + Speed Insights

### Development Tools

- **Testing:** Jest + Playwright + React Testing Library
- **Linting:** ESLint 9 + TypeScript ESLint
- **Formatting:** Prettier
- **Package Manager:** pnpm 8+
- **Version Control:** Git with Husky hooks

---

## 🚀 Getting Started

### Prerequisites

- **Node.js:** ≥ 20.0.0
- **pnpm:** ≥ 8.0.0
- **PostgreSQL:** 15+ (via Supabase)

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/NN224/nnh-ai-studio.git
   cd nnh-ai-studio
   ```

2. **Install dependencies**

   ```bash
   pnpm install
   ```

3. **Set up environment variables**

   ```bash
   cp .env.example .env.local
   ```

   Configure the following required variables:

   ```env
   # Supabase
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   DATABASE_URL=your_database_url

   # AI Providers
   GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_key
   ANTHROPIC_API_KEY=your_claude_key
   OPENAI_API_KEY=your_openai_key

   # Google OAuth & API
   GOOGLE_CLIENT_ID=your_client_id
   GOOGLE_CLIENT_SECRET=your_client_secret

   # Application
   NEXT_PUBLIC_APP_URL=http://localhost:5050
   ```

4. **Validate configuration**

   ```bash
   pnpm run validate:config
   ```

5. **Run database migrations**
   ```bash
   pnpm run db:push
   ```

---

## 💻 Development

### Start Development Server

**Option 1: Next.js only**

```bash
pnpm dev
```

Server runs at: `http://localhost:5050`

**Option 2: Full stack (Next.js + Inngest)**

```bash
pnpm run dev:full
```

- App: `http://localhost:5050`

- Inngest Dev Server: `http://localhost:9288`

### Available Scripts

#### Development

```bash
pnpm dev                  # Start Next.js dev server (port 5050)
pnpm dev:full            # Start both Next.js and Inngest dev server
pnpm inngest             # Start Inngest dev server only
```

#### Building & Testing

```bash
pnpm build               # Production build with validation
pnpm start               # Start production server
pnpm test                # Run all tests
pnpm test:unit           # Run unit tests only
pnpm test:integration    # Run integration tests
pnpm test:e2e            # Run end-to-end tests (Playwright)
pnpm test:e2e:golden     # Run golden path E2E test
pnpm test:coverage       # Generate test coverage report
```

#### Code Quality

```bash
pnpm lint                # Run ESLint
pnpm type-check          # TypeScript type checking
pnpm check:all           # Run full validation suite
pnpm check:fast          # Quick validation (types + lint + unit)
pnpm audit               # Security and performance audit
```

#### Pre-deployment

```bash
pnpm pre-deploy          # Full validation before deploy
pnpm pre-deploy:quick    # Quick pre-deploy checks
pnpm pre-deploy:full     # Comprehensive validation
```

#### Database

```bash
pnpm db:push             # Push schema changes
pnpm db:studio           # Open Drizzle Studio
pnpm db:generate         # Generate migrations
```

#### Internationalization

```bash
pnpm i18n:generate-arabic   # Generate Arabic translations
pnpm i18n:audit             # Audit translation keys
```

---

## 📁 Project Structure

```
nnh-ai-studio/
├── .ai-docs/              # AI agent documentation (single source of truth)
│   ├── README.md          # Documentation entry point
│   ├── ARCHITECTURE.md    # System design and data flow
│   ├── PATTERNS.md        # Code patterns and examples
│   ├── SCHEMA.md          # Database structure
│   └── ...
├── app/                   # Next.js App Router
│   ├── (auth)/           # Authentication pages
│   ├── (dashboard)/      # Dashboard routes
│   ├── actions/          # Server Actions (mutations)
│   ├── api/              # API routes (webhooks, external)
│   └── data/             # Data layer (cached reads)
├── components/           # Reusable React components
│   ├── ui/              # Shadcn UI components
│   └── ...
├── lib/                  # Core utilities and services
│   ├── ai/              # AI providers and memory system
│   ├── db/              # Database schema and client
│   ├── google/          # Google API clients
│   ├── services/        # Business logic services
│   ├── validations/     # Zod schemas
│   └── safe-action.ts   # Safe action wrapper
├── hooks/               # Custom React hooks
├── messages/            # i18n message files
├── public/              # Static assets
├── tests/               # Test suites
│   ├── unit/           # Unit tests
│   ├── integration/    # Integration tests
│   └── e2e/            # End-to-end tests
└── scripts/            # Utility scripts
```

---

## 🏗️ Architecture Highlights

### Server-First Architecture

- **Server Components by default** - Minimize client-side JavaScript
- **Server Actions** - Type-safe mutations with automatic validation
- **Data Layer** - Cached reads via `app/data/`
- **No REST API** - Internal operations use Server Actions; `/api/` only for webhooks

### Security

- **Row-Level Security (RLS)** - Database-level access control
- **Safe Actions** - Automatic auth, validation, and error handling
- **Billing Gates** - Feature access based on subscription tier
- **URL Sanitization** - Prevent XSS attacks
- **Rate Limiting** - Upstash Redis for API protection

### Background Processing

- **Inngest v3** - Reliable job execution with retries
- **Event-driven** - Decoupled async operations
- **Job Types:** Sync jobs, AI jobs, notifications, cleanup

### AI Integration

- **Multi-provider** - Fallback strategy for reliability
- **Structured Output** - Type-safe AI responses
- **Memory System** - Context-aware AI with long-term memory
- **Token Tracking** - Usage monitoring per user

---

## 🧪 Testing

### Test Strategy

- **Unit Tests:** Business logic, utilities, components
- **Integration Tests:** Database operations, API integrations
- **E2E Tests:** Critical user flows (Playwright)

### Running Tests

```bash
# All tests
pnpm test

# Specific test suites
pnpm test:unit          # Fast, isolated tests
pnpm test:integration   # Database + external APIs
pnpm test:e2e          # Full browser automation

# Watch mode (development)
pnpm test:watch

# Coverage report
pnpm test:coverage
```

### Coverage Thresholds

- **Branches:** 30%
- **Functions:** 70%
- **Lines:** 60%
- **Statements:** 60%

---

## 🌍 Internationalization (i18n)

### Supported Languages

- **English (en)** - Default
- **Arabic (ar)** - RTL support

### Adding Translations

1. Add keys to `messages/en.json`
2. Generate Arabic translations:
   ```bash
   pnpm i18n:generate-arabic
   ```
3. Audit for missing keys:
   ```bash
   pnpm i18n:audit <namespace> <directory>
   ```

### Usage in Code

```typescript
import { useTranslations } from 'next-intl';

function MyComponent() {
  const t = useTranslations('namespace');
  return <p>{t('key')}</p>;
}
```

---

## 🚢 Deployment

### Platform

- **Production:** Railway → [www.nnh.ae](https://www.nnh.ae)
- **Automatic deploys** from `main` branch

### Pre-deployment Checklist

```bash
# 1. Validate configuration
pnpm run validate:config

# 2. Run full validation suite
pnpm run pre-deploy

# 3. Check security and performance
pnpm run audit

# 4. Verify build
pnpm run build
```

### Environment Variables

Ensure all production environment variables are set on Railway:

- Supabase credentials

- AI API keys
- Google OAuth credentials
- Stripe keys (if billing enabled)
- Sentry DSN (error tracking)

---

## 📚 Documentation

### For Developers

- **[.ai-docs/README.md](.ai-docs/README.md)** - Start here
- **[AGENTS.md](AGENTS.md)** - Build, lint, test commands
- **[.ai-docs/ARCHITECTURE.md](.ai-docs/ARCHITECTURE.md)** - System design
- **[.ai-docs/PATTERNS.md](.ai-docs/PATTERNS.md)** - Code patterns

### For AI Agents

All AI agent documentation is in `.ai-docs/` directory. Read files in this order:

1. **MEMORY.md** - Owner preferences
2. **SKILL.md** - Tech stack & workflow
3. **RULES.md** - Critical rules
4. **TODO.md** - Current tasks
5. **ARCHITECTURE.md** - System design

---

## 🤝 Contributing

### Code Style

- **TypeScript strict mode** - No `any` types
- **ESLint enforced** - `console.log` not allowed (use `logger`)
- **Prefer `const`** - Immutable by default
- **Format on save** - Prettier integration

### Workflow

1. Create feature branch from `main`
2. Make changes following existing patterns
3. Run validation: `pnpm run check:fast`
4. Commit with descriptive message
5. Open PR with detailed description

### Testing Requirements

- Unit tests for new utility functions
- Integration tests for database operations
- E2E tests for critical user flows

---

## 📄 License

This is a **private repository**. All rights reserved.

---

## 📧 Contact

**NNH AI Studio**  
🌐 Website: [www.nnh.ae](https://www.nnh.ae)  
📧 Email: info@nnh.ae  
📦 Repository: [github.com/NN224/nnh-ai-studio](https://github.com/NN224/nnh-ai-studio)

---

## 🙏 Acknowledgments

Built with:

- [Next.js](https://nextjs.org) - React framework
- [Supabase](https://supabase.com) - Backend platform
- [Drizzle ORM](https://orm.drizzle.team) - TypeScript ORM
- [Inngest](https://inngest.com) - Background jobs
- [Shadcn/ui](https://ui.shadcn.com) - UI components
- [Google Gemini](https://deepmind.google/technologies/gemini/) - AI capabilities

---

_Last updated: February 2026_
