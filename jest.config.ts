/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 * ║   🧪 Jest Configuration - NNH AI Studio                                 ║
 * ╚══════════════════════════════════════════════════════════════════════════╝
 */

import type { Config } from "jest";
import nextJest from "next/jest.js";

const createJestConfig = nextJest({
  dir: "./",
});

const config: Config = {
  displayName: "NNH AI Studio",

  // Test environment
  testEnvironment: "jsdom",

  // Setup files
  setupFilesAfterEnv: ["<rootDir>/tests/setup.ts"],

  // Module paths
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
    "^@/components/(.*)$": "<rootDir>/components/$1",
    "^@/lib/(.*)$": "<rootDir>/lib/$1",
    "^@/hooks/(.*)$": "<rootDir>/hooks/$1",
    "^@/stores/(.*)$": "<rootDir>/stores/$1",
  },

  // Test patterns
  testMatch: [
    "<rootDir>/tests/unit/**/*.test.ts",
    "<rootDir>/tests/unit/**/*.test.tsx",
    "<rootDir>/tests/integration/**/*.test.ts",
  ],

  // Ignore patterns
  testPathIgnorePatterns: [
    "<rootDir>/node_modules/",
    "<rootDir>/.next/",
    "<rootDir>/tests/e2e/",
  ],

  // Coverage
  collectCoverageFrom: [
    "app/**/*.{ts,tsx}",
    "components/**/*.{ts,tsx}",
    "lib/**/*.{ts,tsx}",
    "hooks/**/*.{ts,tsx}",
    "!**/*.d.ts",
    "!**/node_modules/**",
    "!**/.next/**",
    // Exclude Next.js special files and client components
    "!**/page.tsx",
    "!**/layout.tsx",
    "!**/error.tsx",
    "!**/not-found.tsx",
    "!**/global-error.tsx",
    "!**/*-client.tsx",
    "!**/providers.tsx",
    // Exclude problematic files that export objects
    "!**/attributes/page.tsx",
    "!**/insights/insights-client.tsx",
  ],

  coverageThreshold: {
    global: {
      branches: 0.3,
      functions: 0.7,
      lines: 0.6,
      statements: 0.6,
    },
  },

  // Reporters
  reporters: [
    "default",
    [
      "jest-html-reporter",
      {
        pageTitle: "NNH AI Studio Test Report",
        outputPath: "coverage/test-report.html",
        includeFailureMsg: true,
        includeConsoleLog: true,
        includeSuiteFailure: true,
      },
    ],
  ],

  // Timeouts
  testTimeout: 10000,

  // Verbose output
  verbose: true,
};

// Jest requires default export for config
// eslint-disable-next-line import/no-default-export
export default createJestConfig(config);
