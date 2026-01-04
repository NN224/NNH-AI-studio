---
trigger: always_on
---
NNH AI Studio

## Project Overview

NNH AI Studio is a Local SEO SaaS platform built with Next.js 14+ and TypeScript. It leverages Supabase for the database and Drizzle ORM for database access. The platform is designed to manage Google Business Profiles, with a focus on providing AI-powered features to assist users. The frontend is built with Tailwind CSS and Shadcn/ui, and the application uses Inngest for background jobs.

The architecture follows a "Co-Pilot" philosophy, where an AI assistant is embedded in a fixed right sidebar to provide context-aware help to the user. All data mutations are handled through type-safe server actions using the `createSafeAction` utility.

### Key Technologies

- **Framework:** Next.js 14+ (App Router, Server Components)
- **Language:** TypeScript (Strict mode)
- **Database:** Supabase (PostgreSQL)
- **ORM:** Drizzle ORM
- **Styling:** Tailwind CSS + Shadcn/ui
- **State Management:** Zustand
- **Background Jobs:** Inngest v3
- **AI Integration:** Vercel AI SDK (Gemini 1.5 Flash / Pro)

## Building and Running

### Prerequisites

- Node.js
- npm

### Installation

```bash
npm install
```

### Running the Development Server

```bash
npm run dev:full
```

This command starts the Next.js development server and the Inngest development server concurrently. The application will be available at `http://localhost:5050`.

### Building for Production

```bash
npm run build
```

### Running in Production

```bash
npm run start
```

### Testing

- **Unit Tests:** `npm run test:unit`
- **Integration Tests:** `npm run test:integration`
- **End-to-End Tests:** `npm run test:e2e`
- **All Tests:** `npm run test:all`

## Development Conventions

### Server Actions

All data mutations must use the `createSafeAction` utility from `lib/safe-action.ts`. This ensures that all actions are authenticated, validated against a Zod schema, and handle errors gracefully.

### Type Safety

The project is written in TypeScript with strict mode enabled. The use of the `any` type is strictly forbidden. Interfaces for props and API responses should always be defined.

### Component Structure

- **`app/(dashboard)/...`**: Page routes
- **`components/...`**: Reusable UI components
- **`lib/store/...`**: Zustand stores
- **`lib/inngest/...`**: Background functions

### Database Schema

The database schema is defined in `lib/db/schema.ts` using Drizzle ORM. The schema includes tables for profiles, Google accounts, locations, reviews, posts, and keywords, as well as tables for AI-related features like "Business DNA" and a knowledge base. All tables have row-level security policies for Supabase.


## AI Architecture & Tools

- **Context Injection:** The AI uses `lib/store/agent-store.ts` to understand the user's current page (Review Mode, SEO Mode, etc.).
- **Tools Library:** Core AI capabilities are defined in `lib/ai/tools.ts` (e.g., `generate_reply_with_dna`, `get_business_insights`).
- **Layout Pattern:** The dashboard uses a strict 3-Column Layout: `[Nav] - [Content] - [Fixed AI Sidebar]`.