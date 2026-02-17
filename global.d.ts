// Type declarations for plain CSS imports (side-effect imports like `import "./globals.css"`)
// Next.js only provides types for *.module.css by default.
// This declaration satisfies TypeScript's noUncheckedSideEffectImports check.
declare module "*.css" {}
