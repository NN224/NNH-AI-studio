// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
//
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
  {
    files: ["**/*.{js,mjs,cjs,ts,jsx,tsx}"],
    plugins: {
      react: reactPlugin,
      "react-hooks": reactHooksPlugin,
      // import: importPlugin, // Temporarily disabled
    },
    languageOptions: {
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    rules: {
      // React rules
      "react/react-in-jsx-scope": "off",
      "react/prop-types": "off",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",

      // TypeScript rules
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      // 🛡️ Strict Mode: No 'any' allowed
      "@typescript-eslint/no-explicit-any": "error",

      // 🛡️ Standard: No default exports (except Next.js special files)
      // "import/no-default-export": "error", // Temporarily disabled - requires eslint-plugin-import

      // General rules
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "prefer-const": "warn",
    },
    settings: {
      react: {
        version: "detect",
      },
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
      "*.config.js",
      "*.config.mjs",
      "next-env.d.ts",
    ],
  },
  // Edge Functions (Deno) override: relax noisy rules in functions code
  {
    files: ["supabase/functions/**/*.ts"],
    rules: {
      "no-console": "off",
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
  // Test files: relax rules for mocks and test utilities
  {
    files: ["tests/**/*.ts", "tests/**/*.tsx", "tests/**/*.js"],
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
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "no-undef": "off",
    },
  },
  storybook.configs["flat/recommended"],
);
