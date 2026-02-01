/**
 * Jest Configuration for Integration Tests
 */

import nextJest from "next/jest.js";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const createJestConfig = nextJest({
  dir: path.join(__dirname, "../.."),
});

// Jest requires default export for config
// eslint-disable-next-line import/no-default-export
export default createJestConfig({
  displayName: "Integration Tests",
  rootDir: path.join(__dirname, "../.."),
  testEnvironment: "node",
  setupFilesAfterEnv: ["<rootDir>/tests/setup.ts"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
  },
  testMatch: ["<rootDir>/tests/integration/**/*.test.ts"],
  testTimeout: 30000,
  verbose: true,
});
