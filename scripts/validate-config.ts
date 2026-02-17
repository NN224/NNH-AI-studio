#!/usr/bin/env tsx

/**
 * Configuration Validation Script
 *
 * Validates the presence of essential configuration files required for the application to build and run.
 * This script is executed as part of the build process to catch configuration issues early.
 */

import { existsSync } from "fs";
import { join } from "path";
import { logError } from "@/lib/logger";

// Color codes for terminal output
const RED = "\x1b[31m";
const GREEN = "\x1b[32m";
const YELLOW = "\x1b[33m";
const RESET = "\x1b[0m";

interface ConfigFile {
  path: string;
  required: boolean;
  description: string;
}

// Define essential configuration files
const CONFIG_FILES: ConfigFile[] = [
  // Core Next.js configuration
  {
    path: "next.config.mjs",
    required: true,
    description: "Next.js configuration",
  },
  {
    path: "tsconfig.json",
    required: true,
    description: "TypeScript configuration",
  },
  {
    path: "package.json",
    required: true,
    description: "Package manifest",
  },
  // Database configuration
  {
    path: "drizzle.config.ts",
    required: true,
    description: "Drizzle ORM configuration",
  },
  // Build and tooling configuration
  {
    path: "postcss.config.mjs",
    required: true,
    description: "PostCSS configuration (required for Tailwind CSS)",
  },
  {
    path: "eslint.config.mjs",
    required: false,
    description: "ESLint configuration",
  },
  // Testing configuration (not strictly required for build, but important)
  {
    path: "jest.config.ts",
    required: false,
    description: "Jest testing configuration",
  },
  {
    path: "playwright.config.ts",
    required: false,
    description: "Playwright E2E testing configuration",
  },
];

/**
 * Validates the presence of essential configuration files required for the application.
 * @returns Object containing success status, array of errors, and array of warnings
 */
function validateConfigFiles(): {
  success: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];
  const rootDir = process.cwd();

  console.log(`${YELLOW}🔍 Validating configuration files...${RESET}\n`);

  for (const config of CONFIG_FILES) {
    const filePath = join(rootDir, config.path);
    const exists = existsSync(filePath);

    if (exists) {
      console.log(`${GREEN}✓${RESET} ${config.description}: ${config.path}`);
    } else {
      if (config.required) {
        const errorMsg = `Missing required configuration file: ${config.path} (${config.description})`;
        errors.push(errorMsg);
        console.log(`${RED}✗${RESET} ${errorMsg}`);
      } else {
        const warningMsg = `Optional configuration file not found: ${config.path} (${config.description})`;
        warnings.push(warningMsg);
        console.log(`${YELLOW}⚠${RESET} ${warningMsg}`);
      }
    }
  }

  return { success: errors.length === 0, errors, warnings };
}

/**
 * Get application name from package.json or use default
 */
function getAppName(): string {
  try {
    const packageJson = require(join(process.cwd(), "package.json")) as unknown;
    if (
      packageJson &&
      typeof packageJson === "object" &&
      "name" in packageJson &&
      typeof packageJson.name === "string"
    ) {
      return packageJson.name || "Application";
    }
    return "Application";
  } catch {
    return "Application";
  }
}

/**
 * Main execution
 */
function main(): void {
  const appName = getAppName();
  console.log(
    `${YELLOW}═══════════════════════════════════════════════════${RESET}`,
  );
  console.log(`${YELLOW}  ${appName} - Configuration Validation${RESET}`);
  console.log(
    `${YELLOW}═══════════════════════════════════════════════════${RESET}\n`,
  );

  const result = validateConfigFiles();

  console.log(
    `\n${YELLOW}═══════════════════════════════════════════════════${RESET}`,
  );

  if (result.success) {
    console.log(`${GREEN}✓ Configuration validation passed!${RESET}`);
    console.log(
      `${YELLOW}═══════════════════════════════════════════════════${RESET}\n`,
    );

    if (result.warnings.length > 0) {
      console.log(
        `${YELLOW}Note: ${result.warnings.length} optional file(s) missing${RESET}\n`,
      );
    }

    process.exit(0);
  } else {
    console.log(`${RED}✗ Configuration validation failed!${RESET}`);
    console.log(`${RED}Found ${result.errors.length} error(s)${RESET}`);
    console.log(
      `${YELLOW}═══════════════════════════════════════════════════${RESET}\n`,
    );

    logError(`${RED}Error: Missing required configuration files.${RESET}`);
    logError(
      `${RED}Please ensure all required configuration files are present before building.${RESET}\n`,
    );

    process.exit(1);
  }
}

// Run the validation
main();
