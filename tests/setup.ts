/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 * ║   🧪 Jest Setup - NNH AI Studio                                         ║
 * ╚══════════════════════════════════════════════════════════════════════════╝
 */

import "@testing-library/jest-dom";
import {
  mockUser,
  mockSession,
  createMockQueryBuilder,
} from "./mocks/supabase";

// NOTE: MSW v2 has ESM compatibility issues with Jest
// For integration tests (Playwright/Vitest), use tests/mocks/server.ts
// For Jest unit tests, we rely on Jest mocks below

// Re-export mock data for tests
export {
  mockUser,
  mockSession,
  mockBusinessProfile,
  mockLocation,
  mockReview,
  createMockSupabaseClient,
  setupAuthenticatedMock,
  setupUnauthenticatedMock,
  setupMockWithData,
} from "./mocks/supabase";

// =============================================================================
// Global Polyfills
// =============================================================================

// Polyfills for Node environment
import { TextEncoder, TextDecoder } from "util";
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder as typeof global.TextDecoder;

import {
  TransformStream,
  ReadableStream,
  WritableStream,
} from "node:stream/web";
// @ts-expect-error - Mock DB for testing
global.TransformStream = TransformStream;
// @ts-expect-error - Mock DB for testing
global.ReadableStream = ReadableStream;
// @ts-expect-error - Mock DB for testing
global.WritableStream = WritableStream;

// Polyfills for Next.js 15 Web APIs (Request, Response, Headers, FormData)
// These are needed for Server Actions and Next.js 15 web APIs in tests
if (typeof global.Request === "undefined") {
  // @ts-expect-error - Polyfill for Next.js 15
  global.Request = class Request {
    constructor(public url: string, public init?: any) {}
    headers = new Map();
    method = "GET";
  };
}

if (typeof global.Response === "undefined") {
  // @ts-expect-error - Polyfill for Next.js 15
  global.Response = class Response {
    constructor(public body?: any, public init?: any) {}
    status = 200;
    statusText = "OK";
    headers = new Map();
    ok = true;
  };
}

if (typeof global.Headers === "undefined") {
  // @ts-expect-error - Polyfill for Next.js 15
  global.Headers = Map;
}

if (typeof global.FormData === "undefined") {
  // @ts-expect-error - Polyfill for Next.js 15
  global.FormData = class FormData {
    private data: Map<string, any> = new Map();
    append(key: string, value: any) {
      this.data.set(key, value);
    }
    get(key: string) {
      return this.data.get(key);
    }
    has(key: string) {
      return this.data.has(key);
    }
    entries() {
      return this.data.entries();
    }
  };
}

// =============================================================================
// Mock Environment Variables
// =============================================================================

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key";
process.env.OPENAI_API_KEY = "test-openai-key";
process.env.ANTHROPIC_API_KEY = "test-anthropic-key";
process.env.GEMINI_API_KEY = "test-gemini-key";
process.env.GOOGLE_GENERATIVE_AI_API_KEY = "test-google-ai-key";
process.env.DATABASE_URL =
  "postgresql://postgres:postgres@localhost:5432/postgres";

// =============================================================================
// Database Mocks
// =============================================================================

// Define mockDb first so it can be exported and used in jest.mock
export const mockDb = {
  select: jest.fn().mockReturnThis(),
  from: jest.fn().mockReturnThis(),
  innerJoin: jest.fn().mockReturnThis(),
  leftJoin: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  limit: jest.fn().mockImplementation(() => Promise.resolve([])),
  insert: jest.fn().mockReturnThis(),
  values: jest.fn().mockReturnThis(),
  returning: jest.fn().mockImplementation(() => Promise.resolve([])),
  update: jest.fn().mockReturnThis(),
  set: jest.fn().mockReturnThis(),
  delete: jest.fn().mockReturnThis(),
  execute: jest.fn().mockResolvedValue([]),
  // Add then to make the mock object itself awaitable if needed
  then: (onfulfilled: any) => Promise.resolve([]).then(onfulfilled),
};

jest.mock("@/lib/db", () => ({
  db: mockDb,
}));

// =============================================================================
// ESM Module Mocks (chalk v5+, inngest, etc.)
// =============================================================================

// Mock chalk (ESM-only in v5+) with chainable support
// Create a chainable style function that works like chalk.bold.red("x")
jest.mock("chalk", () => {
  const createChainable = (): any => {
    const fn = (str: string) => str;
    const styles = [
      "red",
      "green",
      "blue",
      "yellow",
      "cyan",
      "magenta",
      "white",
      "gray",
      "bold",
      "dim",
      "underline",
    ];

    styles.forEach((style) => {
      Object.defineProperty(fn, style, {
        get() {
          return createChainable();
        },
      });
    });

    return fn;
  };

  const chalk = createChainable();

  return {
    default: chalk,
    // Also export top-level for named imports
    red: chalk.red,
    green: chalk.green,
    blue: chalk.blue,
    yellow: chalk.yellow,
    cyan: chalk.cyan,
    magenta: chalk.magenta,
    white: chalk.white,
    gray: chalk.gray,
    bold: chalk.bold,
    dim: chalk.dim,
    underline: chalk.underline,
  };
});

// Mock inngest to avoid chalk ESM issues
jest.mock("inngest", () => {
  class MockEventSchemas {
    fromRecord() {
      return this;
    }
  }

  return {
    Inngest: jest.fn().mockImplementation(() => ({
      createFunction: jest.fn(),
      send: jest.fn().mockResolvedValue({ ids: ["test-id"] }),
      setEventKey: jest.fn(),
    })),
    EventSchemas: MockEventSchemas,
    slugify: jest.fn((str: string) => str.toLowerCase().replace(/\s+/g, "-")),
  };
});

// Mock inngest/next (serve function)
jest.mock("inngest/next", () => ({
  serve: jest.fn(() => ({
    GET: jest.fn(),
    POST: jest.fn(),
    PUT: jest.fn(),
  })),
}));

// =============================================================================
// Next.js Mocks
// =============================================================================

// Mock next/navigation
jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
    back: jest.fn(),
    forward: jest.fn(),
    refresh: jest.fn(),
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({}),
  redirect: jest.fn(),
  notFound: jest.fn(),
}));

// Mock next/headers
jest.mock("next/headers", () => ({
  cookies: () => ({
    get: jest.fn(),
    set: jest.fn(),
    delete: jest.fn(),
    getAll: jest.fn(() => []),
  }),
  headers: () => new Map(),
}));

// Mock next-intl (ESM module that Jest can't parse)
jest.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "en",
  useMessages: () => ({}),
  useNow: () => new Date(),
  useTimeZone: () => "UTC",
  useFormatter: () => ({
    dateTime: jest.fn(),
    number: jest.fn(),
    relativeTime: jest.fn(),
  }),
  NextIntlClientProvider: ({ children }: { children: React.ReactNode }) =>
    children,
}));

// =============================================================================
// Supabase Mocks
// =============================================================================

jest.mock("@/lib/supabase/client", () => ({
  createClient: jest.fn(() => ({
    auth: {
      getUser: jest
        .fn()
        .mockResolvedValue({
          data: { user: { ...mockUser, id: "test-user-id" } },
          error: null,
        }),
      getSession: jest
        .fn()
        .mockResolvedValue({ data: { session: mockSession }, error: null }),
      signInWithOAuth: jest.fn().mockResolvedValue({ data: {}, error: null }),
      signOut: jest.fn().mockResolvedValue({ error: null }),
      onAuthStateChange: jest.fn(() => ({
        data: { subscription: { unsubscribe: jest.fn() } },
      })),
    },
    from: jest.fn(() => createMockQueryBuilder()),
    rpc: jest.fn().mockResolvedValue({ data: null, error: null }),
    storage: {
      from: jest.fn(() => ({
        upload: jest.fn().mockResolvedValue({
          data: { path: "test-path" },
          error: null,
        }),
        download: jest.fn().mockResolvedValue({
          data: new Blob(),
          error: null,
        }),
        getPublicUrl: jest.fn(() => ({
          data: { publicUrl: "https://example.com/file" },
        })),
      })),
    },
  })),
}));

jest.mock("@/lib/supabase/server", () => ({
  createClient: jest.fn(() => ({
    auth: {
      getUser: jest
        .fn()
        .mockResolvedValue({
          data: { user: { ...mockUser, id: "test-user-id" } },
          error: null,
        }),
      getSession: jest
        .fn()
        .mockResolvedValue({ data: { session: mockSession }, error: null }),
    },
    from: jest.fn(() => createMockQueryBuilder()),
    rpc: jest.fn().mockResolvedValue({ data: null, error: null }),
  })),
}));

// =============================================================================
// Global Setup
// =============================================================================

// Global test timeout
jest.setTimeout(10000);

// Suppress console errors in tests (optional)
const originalError = console.error;
beforeAll(() => {
  console.error = (...args: unknown[]) => {
    if (
      typeof args[0] === "string" &&
      args[0].includes("Warning: ReactDOM.render")
    ) {
      return;
    }
    originalError.call(console, ...args);
  };
});

afterAll(() => {
  console.error = originalError;
});
