import { setupServer } from "msw/node";
import { handlers, errorHandlers } from "./handlers";

/**
 * MSW Server for Integration Tests
 * 
 * Usage in Playwright or Vitest:
 * ```ts
 * import { server } from '@/tests/mocks/server';
 * 
 * beforeAll(() => server.listen());
 * afterEach(() => server.resetHandlers());
 * afterAll(() => server.close());
 * ```
 * 
 * Note: For Jest unit tests, use the mocks in tests/setup.ts instead
 * due to ESM compatibility issues with MSW v2 + Jest.
 */
export const server = setupServer(...handlers);

// Helper to use error handlers for specific tests
export const useErrorHandlers = () => {
  server.use(...errorHandlers);
};

// Helper to reset to default handlers
export const resetHandlers = () => {
  server.resetHandlers();
};
