import type { KnipConfig } from "knip";

export const config: KnipConfig = {
  // Entry points for the application
  entry: [
    "src/main.tsx",
    "src/App.tsx",
    // Vite config
    "vite.config.ts",
    // Test setup
    "src/test/setup.ts",
  ],

  // Project files to analyze
  project: ["src/**/*.{ts,tsx,js,jsx}"],

  // Files to ignore completely
  ignore: [
    // API routes (serverless functions - loaded at runtime)
    "api/**",
    // Service worker (loaded by browser)
    "public/**",
    // Scripts (run manually, not imported)
    "scripts/**",
    // MCP server
    "mcp-*.js",
    // Test files
    "**/*.test.{ts,tsx}",
    "**/*.spec.{ts,tsx}",
    // Type definitions
    "**/*.d.ts",
    // Generated files
    "dist/**",
    "build/**",
    ".railway/**",
  ],

  // Dependencies that are used but knip can't detect
  ignoreDependencies: [
    // Used in API routes (serverless functions)
    "@anthropic-ai/sdk",
    "@google/genai",
    "groq-sdk",
    "openai",
    "resend",
    "stripe",
    "@sentry/node",
    "@vercel/node",
    // Used dynamically or in specific contexts
    "@phosphor-icons/react",
    "@radix-ui/react-tooltip",
    "zod",
    // Type definitions used in dev
    "@types/jszip",
    // MCP server
    "@modelcontextprotocol/sdk",
    // Testing utilities
    "@testing-library/user-event",
    "jest", // May be used by some test configs
    // Used in scripts or dynamically
    "@upstash/redis",
    "js-yaml",
    "tw-animate-css",
    "glob",
  ],

  // Binaries that are used but not in package.json dependencies
  ignoreBinaries: [
    "lsof", // System command
    "vite-bundle-analyzer", // npx command
  ],

  // Exports that appear unused but are actually used
  ignoreExportsUsedInFile: true,

  // Exclude certain issue types from the report
  exclude: [
    // Note: "duplicates" removed to enforce no-default-export policy
    // Project policy requires named exports only; duplicates indicate a violation
    // Enum members are often defined for completeness
    "enumMembers",
  ],

  // Workspaces configuration
  workspaces: {
    ".": {
      entry: ["src/main.tsx"],
      project: ["src/**/*.{ts,tsx}"],
    },
  },

  // Plugin configurations
  vite: {
    config: ["vite.config.ts"],
  },

  vitest: {
    config: ["vite.config.ts"],
  },

  typescript: {
    config: ["tsconfig.json", "tsconfig.app.json", "tsconfig.node.json"],
  },

  eslint: {
    config: ["eslint.config.js"],
  },

  tailwind: {
    config: ["tailwind.config.ts", "tailwind.config.js"],
  },
};

// No default export needed - Knip auto-detects named exports
