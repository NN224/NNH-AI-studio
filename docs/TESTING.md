# 🧪 Testing Strategy - NNH AI Studio

## Overview

This document outlines the comprehensive testing strategy for NNH AI Studio, covering unit tests, integration tests, end-to-end (E2E) tests, and accessibility testing.

## Table of Contents

- [Test Types](#test-types)
- [Running Tests](#running-tests)
- [Test Structure](#test-structure)
- [MSW (Mock Service Worker)](#msw-mock-service-worker)
- [Accessibility Testing](#accessibility-testing)
- [CI/CD Integration](#cicd-integration)
- [Coverage Reporting](#coverage-reporting)
- [Writing Tests](#writing-tests)
- [Troubleshooting](#troubleshooting)

---

## Test Types

### 1. Unit Tests
**Location:** `tests/unit/`

Unit tests focus on testing individual components and functions in isolation.

- **Framework:** Jest + React Testing Library
- **Coverage Target:** 50%+
- **Run Command:** `npm run test:unit`

**Examples:**
- Button component accessibility
- Form validation logic
- Utility functions
- Safe action architecture

### 2. Integration Tests
**Location:** `tests/integration/`

Integration tests verify that multiple modules work together correctly.

- **Framework:** Jest
- **Timeout:** 120 seconds
- **Run Command:** `npm run test:integration`

**Examples:**
- AI tools integration
- Database operations
- Inngest background jobs
- API endpoints

### 3. End-to-End (E2E) Tests
**Location:** `tests/e2e/`

E2E tests simulate real user scenarios in a browser environment.

- **Framework:** Playwright
- **Browsers:** Chromium (primary), Firefox, WebKit
- **Run Command:** `npm run test:e2e:golden`

**Examples:**
- Landing page load
- Login flow
- Dashboard navigation
- Core feature workflows

### 4. Accessibility Tests
**Location:** `tests/unit/accessibility.test.tsx`

Automated accessibility testing to ensure WCAG 2.1 AA compliance.

- **Framework:** jest-axe
- **Standards:** WCAG 2.1 Level AA
- **Components Covered:** All UI components

---

## Running Tests

### Quick Commands

```bash
# Run all unit tests
npm run test:unit

# Run integration tests
npm run test:integration

# Run E2E tests (golden path only)
npm run test:e2e:golden

# Run all E2E tests
npm run test:e2e

# Run E2E tests in headed mode (see browser)
npm run test:e2e:headed

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage

# Run all tests
npm run test:all
```

### CI/CD Tests

```bash
# Run full CI test suite
npm run test:ci
```

---

## Test Structure

```
tests/
├── unit/                    # Unit tests
│   ├── accessibility.test.tsx
│   └── example.test.ts
├── integration/             # Integration tests
│   ├── ai-tools.test.ts
│   └── inngest.test.ts
├── e2e/                     # End-to-end tests
│   ├── golden-path.spec.ts
│   ├── performance.spec.ts
│   └── visual.spec.ts
├── mocks/                   # Mock data and handlers
│   ├── handlers.ts         # MSW request handlers
│   ├── server.ts           # MSW server for Node
│   ├── browser.ts          # MSW worker for browser
│   └── supabase.ts         # Supabase mocks
├── utils/                   # Test utilities
│   └── test-helpers.ts     # Common helpers
└── setup.ts                 # Jest setup file
```

---

## MSW (Mock Service Worker)

MSW intercepts network requests during tests, allowing us to test without hitting real APIs.

### Supported APIs

- **Supabase Auth** (login, logout, token refresh)
- **Supabase Database** (business profiles, reviews, posts)
- **Google Business Profile API** (locations, reviews)
- **AI APIs** (OpenAI, Anthropic, Gemini)
- **Inngest** (background job triggers)

### Using MSW in Tests

#### Jest Unit Tests

```typescript
// MSW is automatically configured in tests/setup.ts
// Use Jest mocks instead for compatibility

import { generateText } from 'ai';

jest.mock('ai', () => ({
  generateText: jest.fn().mockResolvedValue({
    text: 'Mock response'
  })
}));
```

#### Playwright E2E Tests

```typescript
// tests/e2e/example.spec.ts
import { test, expect } from '@playwright/test';
import { server } from '../mocks/server';
import { http, HttpResponse } from 'msw';

test.beforeAll(() => server.listen());
test.afterEach(() => server.resetHandlers());
test.afterAll(() => server.close());

test('example test', async ({ page }) => {
  // Override a specific handler
  server.use(
    http.get('*/rest/v1/reviews*', () => {
      return HttpResponse.json([{ id: '1', rating: 5 }]);
    })
  );
  
  await page.goto('/reviews');
  // Test assertions
});
```

### Error Scenarios

```typescript
import { useErrorHandlers } from '../mocks/server';

// Test error handling
useErrorHandlers(); // Switches to error responses
```

---

## Accessibility Testing

All UI components are tested for WCAG 2.1 AA compliance using jest-axe.

### Running Accessibility Tests

```bash
npm run test -- tests/unit/accessibility.test.tsx
```

### What's Tested

- ✅ Button components (all variants)
- ✅ Form controls (inputs, selects, checkboxes, radio buttons)
- ✅ Dialogs and modals
- ✅ Navigation and landmarks
- ✅ Color contrast ratios
- ✅ Focus management
- ✅ Images and alt text
- ✅ Tables and data structures
- ✅ ARIA attributes

### Writing Accessibility Tests

```typescript
import { render } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';

expect.extend(toHaveNoViolations);

it('should have no accessibility violations', async () => {
  const { container } = render(<YourComponent />);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
```

---

## CI/CD Integration

### GitHub Actions Workflow

The CI/CD pipeline runs on every push and pull request to `main` and `develop` branches.

#### Jobs

1. **Quality** - Linting and type checking
2. **Test** - Unit and integration tests with coverage
3. **Build** - Production build verification
4. **E2E** - End-to-end tests on built application
5. **Security** - Vulnerability scanning
6. **Deploy** - Deploy to Railway (main branch only)

### Test Artifacts

All test runs upload artifacts for debugging:

- 📊 Coverage reports
- 📸 Playwright screenshots and videos
- 📄 HTML test reports
- 🔍 Test results JSON

**Access artifacts:** Go to Actions → Select run → Scroll to "Artifacts"

---

## Coverage Reporting

### Codecov Integration

Coverage reports are automatically uploaded to Codecov on every CI run.

- **Service:** [Codecov](https://codecov.io)
- **Token:** Stored in GitHub Secrets as `CODECOV_TOKEN`
- **Reports:** `lcov.info`, `coverage-final.json`

### Local Coverage

```bash
# Generate coverage report
npm run test:coverage

# View HTML report
open coverage/lcov-report/index.html
```

### Coverage Thresholds

```json
{
  "global": {
    "branches": 50,
    "functions": 50,
    "lines": 50,
    "statements": 50
  }
}
```

---

## Writing Tests

### Test Utilities

Common test utilities are available in `tests/utils/test-helpers.ts`:

```typescript
import {
  renderWithProviders,
  mockUserSession,
  mockBusinessProfile,
  mockReview,
  waitForAsync
} from '@/tests/utils/test-helpers';

// Use in tests
const { container } = renderWithProviders(<MyComponent />);
```

### Mock Data

Pre-configured mock data is available:

```typescript
import {
  mockUser,
  mockSession,
  mockBusinessProfile,
  mockLocation,
  mockReview
} from '@/tests/setup';
```

### Best Practices

1. **Arrange-Act-Assert Pattern**
   ```typescript
   it('should do something', () => {
     // Arrange - Set up test data
     const input = { value: 'test' };
     
     // Act - Execute the code
     const result = myFunction(input);
     
     // Assert - Verify the result
     expect(result).toBe('expected');
   });
   ```

2. **Test User Behavior, Not Implementation**
   ```typescript
   // ❌ Bad - tests implementation
   expect(component.state.counter).toBe(1);
   
   // ✅ Good - tests user-visible behavior
   expect(screen.getByText('Count: 1')).toBeInTheDocument();
   ```

3. **Use Descriptive Test Names**
   ```typescript
   // ❌ Bad
   it('works', () => { ... });
   
   // ✅ Good
   it('should display error message when email is invalid', () => { ... });
   ```

4. **Avoid Test Interdependence**
   ```typescript
   // Each test should be independent
   beforeEach(() => {
     // Reset state before each test
   });
   ```

---

## Troubleshooting

### Common Issues

#### 1. MSW Not Intercepting Requests

**Problem:** Network requests hitting real APIs instead of mocks.

**Solution:**
```bash
# Reinitialize MSW service worker
npx msw init public/ --save
```

#### 2. TextEncoder Not Defined

**Problem:** Node environment missing TextEncoder polyfill.

**Solution:** Already fixed in `tests/setup.ts`:
```typescript
import { TextEncoder, TextDecoder } from 'util';
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;
```

#### 3. Jest Tests Timing Out

**Problem:** Async operations taking too long.

**Solution:**
```typescript
// Increase timeout for specific test
it('slow test', async () => { ... }, 30000); // 30 seconds

// Or globally in jest.config.ts
testTimeout: 10000
```

#### 4. E2E Tests Failing in CI

**Problem:** Tests pass locally but fail in CI.

**Solution:**
- Check application startup logs
- Verify environment variables are set
- Review Playwright artifacts in GitHub Actions
- Increase wait timeouts for slower CI environment

#### 5. Coverage Thresholds Not Met

**Problem:** Coverage below 50% threshold.

**Solution:**
- Add more unit tests for uncovered files
- Focus on critical business logic first
- Use coverage report to identify gaps:
  ```bash
  npm run test:coverage
  open coverage/lcov-report/index.html
  ```

---

## Environment Variables for Testing

```bash
# Mock values set automatically in tests/setup.ts
NEXT_PUBLIC_SUPABASE_URL=https://test.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=test-anon-key
SUPABASE_SERVICE_ROLE_KEY=test-service-role-key
OPENAI_API_KEY=test-openai-key
ANTHROPIC_API_KEY=test-anthropic-key
GEMINI_API_KEY=test-gemini-key
```

---

## Next Steps

### Improving Test Coverage

1. **Add more unit tests** for business logic
2. **Add integration tests** for API routes
3. **Add E2E tests** for critical user journeys
4. **Add visual regression tests** using Playwright

### Test Maintenance

- Review and update tests when features change
- Keep mock data in sync with real schemas
- Monitor flaky tests and fix root causes
- Update dependencies regularly

---

## Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [Playwright Documentation](https://playwright.dev/)
- [MSW Documentation](https://mswjs.io/docs/)
- [jest-axe Documentation](https://github.com/nickcolley/jest-axe)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)

---

## Support

For questions or issues with testing:
1. Check this documentation
2. Review existing test examples
3. Check CI/CD logs for error details
4. Contact the development team

---

**Last Updated:** January 2026
**Maintained by:** NNH AI Studio Team
