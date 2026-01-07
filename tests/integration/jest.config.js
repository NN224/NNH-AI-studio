/**
 * Jest Configuration for Integration Tests
 */

const nextJest = require("next/jest.js");
const path = require("path");

const createJestConfig = nextJest({
  dir: path.join(__dirname, "../.."),
});

module.exports = createJestConfig({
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
