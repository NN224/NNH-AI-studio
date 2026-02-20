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

// Ensure fetch is available (Jest/jsdom can lack it; AI SDK needs it)
// Must return a proper Response with iterable headers to avoid "response.headers is not iterable"
if (
  typeof global.fetch === "undefined" &&
  typeof globalThis.fetch !== "undefined"
) {
  global.fetch = globalThis.fetch;
} else if (typeof global.fetch === "undefined") {
  global.fetch = (async (_input: RequestInfo | URL, _init?: RequestInit) => {
    return new Response(JSON.stringify({}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }) as typeof fetch;
}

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

// Polyfills for Next.js 15 Web APIs (Headers first, then Request/Response/FormData)
// WHATWG-compatible minimal implementations for Server Actions and Next.js 15 in tests
if (typeof global.Headers === "undefined") {
  // @ts-expect-error - Polyfill for Next.js 15 (Headers-compatible: get returns string | null)
  global.Headers = class Headers {
    private _map = new Map<string, string>();

    constructor(init?: HeadersInit) {
      if (
        init &&
        typeof init === "object" &&
        !Array.isArray(init) &&
        !("forEach" in init)
      ) {
        for (const [k, v] of Object.entries(init))
          if (v !== null) this._map.set(k.toLowerCase(), String(v));
      } else if (Array.isArray(init)) {
        for (const [k, v] of init) this._map.set(k.toLowerCase(), String(v));
      } else if (init && typeof init === "object" && "forEach" in init) {
        (init as unknown as Headers).forEach((v: string, k: string) => {
          this._map.set(k.toLowerCase(), v);
        });
      }
    }

    get(name: string): string | null {
      return this._map.get(name.toLowerCase()) ?? null;
    }

    set(name: string, value: string): void {
      this._map.set(name.toLowerCase(), value);
    }

    append(name: string, value: string): void {
      const key = name.toLowerCase();
      const prev = this._map.get(key);
      this._map.set(key, prev !== null ? `${prev}, ${value}` : value);
    }

    has(name: string): boolean {
      return this._map.has(name.toLowerCase());
    }

    delete(name: string): void {
      this._map.delete(name.toLowerCase());
    }

    entries(): IterableIterator<[string, string]> {
      return this._map.entries();
    }

    forEach(
      callback: (
        value: string,
        key: string,
        parent: globalThis.Headers,
      ) => void,
    ): void {
      this._map.forEach((value, key) => {
        callback(value, key, this as unknown as globalThis.Headers);
      });
    }

    keys(): IterableIterator<string> {
      return this._map.keys();
    }

    values(): IterableIterator<string> {
      return this._map.values();
    }
  };
}

if (typeof global.Request === "undefined") {
  const PolyfillHeaders = global.Headers as typeof Headers;
  // @ts-expect-error - Polyfill for Next.js 15
  global.Request = class Request {
    url: string;
    method: string;
    headers: InstanceType<typeof PolyfillHeaders>;
    body: unknown;
    private _init?: RequestInit;

    constructor(input: string | URL, init?: RequestInit) {
      this.url = typeof input === "string" ? input : input.href;
      this._init = init;
      this.method = init?.method ?? "GET";
      this.headers = new PolyfillHeaders(init?.headers as HeadersInit);
      this.body = init?.body;
    }

    async json(): Promise<unknown> {
      if (this.body === null) throw new TypeError("Body is null");
      if (typeof this.body === "string") return JSON.parse(this.body);
      if (this.body instanceof ArrayBuffer) {
        return JSON.parse(new TextDecoder().decode(this.body));
      }
      throw new TypeError("Unsupported body type for json()");
    }

    async text(): Promise<string> {
      if (this.body === null) return "";
      if (typeof this.body === "string") return this.body;
      if (this.body instanceof ArrayBuffer) {
        return new TextDecoder().decode(this.body);
      }
      return String(this.body);
    }

    async arrayBuffer(): Promise<ArrayBuffer> {
      if (this.body === null) return new ArrayBuffer(0);
      if (this.body instanceof ArrayBuffer) return this.body;
      if (typeof this.body === "string") {
        return new TextEncoder().encode(this.body).buffer;
      }
      return new ArrayBuffer(0);
    }

    clone(): Request {
      return new (global.Request as typeof Request)(this.url, {
        ...this._init,
        body: this.body as BodyInit | null,
      });
    }
  };
}

if (typeof global.Response === "undefined") {
  // @ts-expect-error - Polyfill for Next.js 15
  global.Response = class Response {
    body: unknown;
    status: number;
    statusText: string;
    headers: Headers;
    ok: boolean;

    constructor(body?: BodyInit | null, init?: ResponseInit) {
      this.body = body ?? null;
      this.status = init?.status ?? 200;
      this.statusText = init?.statusText ?? "OK";
      this.headers = new Headers(init?.headers as HeadersInit);
      this.ok = this.status >= 200 && this.status < 300;
    }

    async json(): Promise<unknown> {
      if (this.body === null) throw new TypeError("Body is null");
      if (typeof this.body === "string") return JSON.parse(this.body);
      if (this.body instanceof ArrayBuffer) {
        return JSON.parse(new TextDecoder().decode(this.body));
      }
      return this.body as unknown;
    }

    async text(): Promise<string> {
      if (this.body === null) return "";
      if (typeof this.body === "string") return this.body;
      if (this.body instanceof ArrayBuffer) {
        return new TextDecoder().decode(this.body);
      }
      return String(this.body);
    }

    clone(): Response {
      return new Response(this.body as BodyInit | null, {
        status: this.status,
        statusText: this.statusText,
        headers: this.headers,
      });
    }

    static json(data: unknown, init?: ResponseInit): Response {
      return new Response(JSON.stringify(data), {
        ...init,
        headers: {
          "Content-Type": "application/json",
          ...(init?.headers as Record<string, string>),
        },
      });
    }
  };
}

if (typeof global.FormData === "undefined") {
  // @ts-expect-error - Polyfill for Next.js 15 (WHATWG FormData: get returns FormDataEntryValue | null, getAll returns array)
  global.FormData = class FormData {
    private _entries: Array<[string, string | Blob]> = [];

    append(name: string, value: string | Blob): void {
      this._entries.push([name, value]);
    }

    set(name: string, value: string | Blob): void {
      this.delete(name);
      this._entries.push([name, value]);
    }

    get(name: string): string | Blob | null {
      const v = this._entries.find(([k]) => k === name);
      return v ? v[1] : null;
    }

    getAll(name: string): (string | Blob)[] {
      return this._entries.filter(([k]) => k === name).map(([, v]) => v);
    }

    has(name: string): boolean {
      return this._entries.some(([k]) => k === name);
    }

    delete(name: string): void {
      this._entries = this._entries.filter(([k]) => k !== name);
    }

    forEach(
      callback: (value: string | File, key: string, parent: FormData) => void,
    ): void {
      this._entries.forEach(([k, v]) => {
        callback(v as string | File, k, this);
      });
    }

    keys(): IterableIterator<string> {
      const arr = this._entries.map(([k]) => k);
      return arr[Symbol.iterator]();
    }

    values(): IterableIterator<string | File> {
      const arr = this._entries.map(([, v]) => v as string | File);
      return arr[Symbol.iterator]();
    }

    entries(): IterableIterator<[string, string | File]> {
      const arr = this._entries.map(
        ([k, v]) => [k, v as string | File] as [string, string | File],
      );
      return arr[Symbol.iterator]();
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

// Mock AI embeddings to avoid "fetch2 is not a function" in Jest (AI SDK uses fetch internally)
// and to prevent real API calls during unit tests
jest.mock("@/lib/ai/embeddings", () => {
  const mockVec = new Array(768).fill(0).map((_, i) => (i % 100) / 1000);
  return {
    generateEmbedding: jest.fn().mockResolvedValue(mockVec),
    generateBatchEmbeddings: jest
      .fn()
      .mockImplementation((texts: string[]) =>
        Promise.resolve(texts.map(() => mockVec)),
      ),
    cosineSimilarity: jest.fn((a: number[], b: number[]) => {
      if (a.length !== b.length) return 0;
      let dot = 0,
        na = 0,
        nb = 0;
      for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        na += a[i] * a[i];
        nb += b[i] * b[i];
      }
      return na && nb ? dot / (Math.sqrt(na) * Math.sqrt(nb)) : 0;
    }),
    prepareTextForEmbedding: jest.fn((t: string) => t?.trim() ?? ""),
    generateQueryHash: jest.fn((q: string) => `hash-${q}`),
  };
});

jest.mock("@/lib/ai/adapter", () => {
  const mockVec = new Array(768).fill(0).map((_, i) => (i % 100) / 1000);
  return {
    generateEmbedding: jest.fn().mockResolvedValue(mockVec),
    generateAIResponse: jest.fn().mockResolvedValue("Mock AI response"),
    getGracefulReviewReply: jest.fn(
      (name: string, business: string, _rating: number) =>
        `Thank you ${name} from ${business}!`,
    ),
    GRACEFUL_FALLBACK_RESPONSES: {
      reviewReply: {
        positive: () => "",
        neutral: () => "",
        negative: () => "",
      },
      description: () => "",
      chat: "Service temporarily unavailable.",
    },
  };
});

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

// Suppress logger output during tests (expected errors from mocks/DB are noisy)
jest.mock("@/lib/logger", () => {
  const noop = () => {};
  return {
    logError: jest.fn(noop),
    logWarn: jest.fn(noop),
    logInfo: jest.fn(noop),
    logger: {
      debug: noop,
      info: noop,
      warn: noop,
      error: noop,
    },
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
      getUser: jest.fn().mockResolvedValue({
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
      getUser: jest.fn().mockResolvedValue({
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
