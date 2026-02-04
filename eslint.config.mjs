// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
//
// PRODUCTION MODE: Strict rules enforced - NO suppressions allowed
// POLICY: Never use default exports — always use named exports.
//
// Note on import/no-default-export enforcement:
// This rule is currently disabled because eslint-plugin-import is temporarily disabled due to
// ESLint v9 flat config compatibility issues. Tracked in: TODO: Add GitHub issue/ticket link
// Target re-enablement: TODO: Add milestone or date
//
// When re-enabling eslint-plugin-import, apply "import/no-default-export": "error" in the top-level
// rules and add "off" overrides in the Next.js/Edge/YouTube/Test-specific configs where
// default exports are legitimately required.
//
// Temporary mitigation: Manual code reviews to enforce named exports policy.
//
import storybook from "eslint-plugin-storybook";
import js from "@eslint/js";
import reactPlugin from "eslint-plugin-react";
import reactHooksPlugin from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";
// import importPlugin from "eslint-plugin-import"; // Temporarily disabled

export default tseslint.config(
  // Base configs
  js.configs.recommended,
  ...tseslint.configs.recommended,

  // Default config for ALL files: WARN for type safety (not error)
  {
    files: ["**/*.{js,mjs,cjs,ts,jsx,tsx}"],
    plugins: {
      react: reactPlugin,
      "react-hooks": reactHooksPlugin,
    },
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    rules: {
      // React rules - always ERROR
      "react/react-in-jsx-scope": "off",
      "react/prop-types": "off",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",

      // TypeScript rules - WARN for gradual improvement
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/explicit-function-return-type": "warn",
      "@typescript-eslint/strict-boolean-expressions": "warn",
      "@typescript-eslint/no-floating-promises": "warn",
      "@typescript-eslint/no-misused-promises": "warn",

      // General rules - ERROR only for critical issues
      "no-console": "error",
      "prefer-const": "error",
      eqeqeq: ["error", "always"],
      "no-var": "error",
      "no-implicit-coercion": "error",
    },
    settings: {
      react: {
        version: "detect",
      },
    },
  },

  // CRITICAL files: Gradual improvement
  // NOTE: These rules are temporarily set to "warn" (instead of "error") to
  //       unblock ongoing refactors and the migration to the ESLint flat
  //       config. New code should still aim to be clean at "error" level,
  //       and warnings in these files MUST be treated as actionable.
  // TODO: By 2025-06-30, review outstanding warnings in the files below and
  //       switch these rules back to "error" once the codebase is compliant.
  {
    files: [
      "app/layout.tsx",
      "app/error.tsx",
      "app/global-error.tsx",
      "app/(dashboard)/layout.tsx",
      "components/layout/**/*.tsx",
      "components/auth/**/*.tsx",
      "components/ui/button.tsx",
      "components/ui/card.tsx",
      "components/ui/dialog.tsx",
      "components/ui/input.tsx",
    ],
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/explicit-function-return-type": "warn",
      "@typescript-eslint/strict-boolean-expressions": "warn",
      "@typescript-eslint/no-floating-promises": "warn",
      "@typescript-eslint/no-misused-promises": "warn",
    },
  },
  // Overrides for Next.js special files (default exports required).
  // See Note at top for import/no-default-export when re-enabling.
  {
    files: [
      "app/**/page.tsx",
      "app/**/layout.tsx",
      "app/**/loading.tsx",
      "app/**/error.tsx",
      "app/**/not-found.tsx",
      "app/**/template.tsx",
      "app/**/default.tsx",
      "app/sitemap.ts",
      "app/robots.ts",
      "middleware.ts",
      "next.config.mjs",
      "eslint.config.mjs",
      "app/api/**/route.ts",
    ],
    rules: {},
  },
  // Ignore patterns
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      ".vercel/**",
      "out/**",
      "build/**",
      "dist/**",
      "public/**",
      "scripts/**",
      "storybook-static/**",
      "coverage/**",
      ".nyc_output/**",
      "*.config.js",
      "*.config.mjs",
      "*.config.ts",
      "next-env.d.ts",
      "newrelic.js",
      "tests/**/jest.config.mjs",
      "tests/**/jest.config.js",
      "playwright.config.ts",
      "playwright.config.js",
    ],
  },
  // Edge Functions (Deno): production strict - no suppressions
  {
    files: ["supabase/functions/**/*.ts"],
    rules: {},
  },
  // Test files: relaxed rules
  {
    files: [
      "tests/**/*.ts",
      "tests/**/*.tsx",
      "tests/**/*.js",
      "**/*.test.ts",
      "**/*.spec.ts",
    ],
    languageOptions: {
      globals: {
        describe: "readonly",
        it: "readonly",
        expect: "readonly",
        beforeEach: "readonly",
        afterEach: "readonly",
        beforeAll: "readonly",
        afterAll: "readonly",
        jest: "readonly",
        module: "readonly",
      },
    },
    rules: {
      "no-console": "off",
      "@typescript-eslint/explicit-function-return-type": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/strict-boolean-expressions": "off",
    },
  },
  // Scripts and fix files: relaxed rules
  {
    files: [
      "scripts/**/*",
      "*.config.{js,mjs,ts}",
      "fix-*.{js,mjs}",
      "auto-*.{js,mjs}",
    ],
    rules: {
      "no-console": "off",
      "@typescript-eslint/explicit-function-return-type": "off",
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
  // Error boundaries and error pages: console.error allowed for debugging
  {
    files: [
      "**/*error*.tsx",
      "**/*Error*.tsx",
      "app/global-error.tsx",
      "app/**/error.tsx",
    ],
    rules: {
      "no-console": "warn", // Warn instead of error - will be replaced with logger gradually
    },
  },
  // Server actions: console for debugging (will migrate to New Relic)
  {
    files: ["app/actions/**/*.ts", "app/data/**/*.ts", "lib/**/*.ts"],
    rules: {
      "no-console": "warn", // Warn instead of error
    },
  },
  storybook.configs["flat/recommended"],
);
