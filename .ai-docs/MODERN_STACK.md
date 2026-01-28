# MODERN_STACK.md - 2026 Tech Standards

This document defines the approved technology stack and modern coding standards for NNH AI Studio in 2026. AI agents MUST NOT use legacy libraries or patterns listed here.

## 🚀 Approved Modern Stack (2026)

| Category | Approved Technology | Why? |
| :--- | :--- | :--- |
| **Data Fetching** | Native `fetch` / Server Components | Standardized, no extra weight. |
| **State Management** | React Server State / `useActionState` | Native React 19+ patterns. |
| **Date Handling** | `date-fns` v4+ or `Temporal` API | Modern, tree-shakeable. |
| **Validation** | `zod` v4+ | Best-in-class TypeScript integration. |
| **Styling** | Tailwind CSS v4+ | Zero-runtime, highly performant. |
| **Database** | Drizzle ORM | Type-safe, lightweight. |
| **AI Integration** | Vercel AI SDK v4+ | Standardized AI patterns. |

## 🚫 Legacy Package Blacklist (DO NOT USE)

If an AI agent needs a functionality provided by these, use the **Modern Alternative** instead.

| Legacy Package | Modern Alternative | Reason |
| :--- | :--- | :--- |
| `axios` | Native `fetch` | Extra bundle size, `fetch` is now fully featured. |
| `moment` | `date-fns` or `Temporal` | `moment` is legacy, huge, and mutable. |
| `dayjs` | `date-fns` | `date-fns` has better tree-shaking for 2026. |
| `lodash` | Native ES2026+ methods | Most lodash functions are now native in JS. |
| `classnames` | `clsx` or `tailwind-merge` | Faster and lighter. |
| `react-query` | `@tanstack/react-query` v5+ | Ensure latest version is used. |

## 🛠️ Coding Standards

1. **Native over Libraries**: If a feature is available natively in Node.js 22+ or Chrome 130+, use the native version.
2. **Strict ESM**: No CommonJS (`require`). Use only ESM (`import/export`).
3. **AI-First Logic**: Use the latest Vercel AI SDK patterns for all AI operations.
4. **Zero-any Policy**: Never use `any`. Use generics or specific types.
