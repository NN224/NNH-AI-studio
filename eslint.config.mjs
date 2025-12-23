import js from '@eslint/js'
import tseslint from '@typescript-eslint/eslint-plugin'
import tsParser from '@typescript-eslint/parser'
import next from '@next/eslint-plugin-next'
import globals from 'globals'

export default [
  // Base JavaScript safety (hard)
  js.configs.recommended,

  // =========================
  // Frontend (Next.js / AI code)
  // =========================
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        project: './tsconfig.json',
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
      globals: {
        ...globals.browser,
        ...globals.es2021,
        process: 'readonly',
        React: 'readonly',
      },
    },
    plugins: {
      '@typescript-eslint': tseslint,
      '@next/next': next,
    },
    rules: {
      // ---------------------
      // Next.js safety
      // ---------------------
      ...next.configs.recommended.rules,

      // React (Next.js doesn't need React import)
      'react/react-in-jsx-scope': 'off',

      // ---------------------
      // Disable JS rule, use TS instead
      // ---------------------
      'no-unused-vars': 'off',

      // ---------------------
      // AI CRITICAL SAFETY (ERROR)
      // ---------------------
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
      'no-constant-condition': 'error',
      'no-debugger': 'error',

      // ---------------------
      // AI COMMON MISTAKES (WARN)
      // ---------------------
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-non-null-assertion': 'warn',
      '@typescript-eslint/no-unsafe-assignment': 'warn',
      '@typescript-eslint/no-unsafe-call': 'warn',
      '@typescript-eslint/no-unsafe-member-access': 'warn',
      '@typescript-eslint/no-unsafe-return': 'warn',

      // ---------------------
      // Logging discipline
      // ---------------------
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },

  // =========================
  // Backend / scripts (Node.js)
  // =========================
  {
    files: ['scripts/**/*.ts', '*.config.ts', '**/*.ts'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    rules: {
      // scripts ممكن تطبع
      'no-console': 'off',

      // لكن الوعود لازم تكون صحيحة
      '@typescript-eslint/no-floating-promises': 'error',
    },
  },

  // =========================
  // Ignore generated stuff
  // =========================
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'dist/**',
      'build/**',
      'out/**',
    ],
  },
]