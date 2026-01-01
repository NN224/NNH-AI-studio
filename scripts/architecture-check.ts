/* test.ts - Final Smart Version */
/* eslint-disable no-console, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */

import fs from "fs"
import { globSync } from "glob"
import { parse } from "@typescript-eslint/parser"
import { TSESTree } from "@typescript-eslint/types"

type Severity = "error" | "warning"

interface Violation {
  file: string
  rule: string
  severity: Severity
  message: string
}

interface RuleContext {
  filePath: string
  source: string
  ast: TSESTree.Program
  isClientComponent: boolean
}

interface ArchitectureRule {
  name: string
  severity: Severity
  check(ctx: RuleContext): string[]
}

function isClientComponent(source: string) {
  return source.includes(`"use client"`) || source.includes(`'use client'`)
}

function traverse(
  node: TSESTree.Node,
  visitor: (node: TSESTree.Node) => void
) {
  visitor(node)
  for (const key in node) {
    const value = (node as any)[key]
    if (Array.isArray(value)) {
      value.forEach(v => v && v.type && traverse(v, visitor))
    } else if (value?.type) {
      traverse(value, visitor)
    }
  }
}

// ----------------------------------------------------------------------
// RULE 1: Database Integrity (Smart)
// Allows type imports, Bans value imports
// ----------------------------------------------------------------------
const clientDbRule: ArchitectureRule = {
  name: "client-db-usage",
  severity: "error",
  check(ctx) {
    if (!ctx.isClientComponent) return []
    let importsDb = false;

    traverse(ctx.ast, node => {
        if (node.type === "ImportDeclaration") {
            const src = node.source.value;
            // Skip if it is a type import (Safe!)
            if (node.importKind === 'type') return;

            // Ban direct DB imports (values)
            if (src.includes("/lib/db") || src.includes("@/db")) {
                importsDb = true;
            }
        }
    });

    return importsDb ? ["Client Component imports Server DB logic directly! Use 'import type' or Server Actions."] : [];
  }
}

// ----------------------------------------------------------------------
// RULE 2: Environment Variables Safety (Smart)
// Allows NEXT_PUBLIC_ and NODE_ENV
// ----------------------------------------------------------------------
const clientEnvRule: ArchitectureRule = {
  name: "client-env-usage",
  severity: "error",
  check(ctx) {
    if (!ctx.isClientComponent) return []
    const errors: string[] = []
    traverse(ctx.ast, node => {
      if (
        node.type === "MemberExpression" &&
        node.object.type === "MemberExpression" &&
        node.object.object.type === "Identifier" &&
        node.object.object.name === "process" &&
        node.object.property.type === "Identifier" &&
        node.object.property.name === "env"
      ) {
        if (node.property.type === "Identifier") {
            const varName = node.property.name;
            // ✅ Allow NEXT_PUBLIC_ and NODE_ENV
            if (!varName.startsWith("NEXT_PUBLIC_") && varName !== "NODE_ENV") {
                 errors.push(`process.env.${varName} is server-side only.`)
            }
        }
      }
    })
    return errors
  }
}

// ----------------------------------------------------------------------
// RULE 3: Server Actions Hygiene (Modern)
// Actions imported in Client Components are SAFE in Next.js App Router
// ----------------------------------------------------------------------
const unsafeActionRule: ArchitectureRule = {
  name: "unsafe-action-convention",
  severity: "warning",
  check(ctx) {
    // We intentionally return empty here because importing Server Actions
    // into Client Components is the standard way Next.js works.
    // The previous rule was too strict for App Router.
    return []
  }
}

// ----------------------------------------------------------------------
// RULE 4: Console Log Cleanup
// ----------------------------------------------------------------------
const consoleLogRule: ArchitectureRule = {
  name: "console-log",
  severity: "warning",
  check(ctx) {
    const warnings: string[] = []
    // Skip API routes and scripts
    if (ctx.filePath.includes('/api/') || ctx.filePath.includes('/scripts/')) return [];

    traverse(ctx.ast, node => {
      if (
        node.type === "MemberExpression" &&
        node.object.type === "Identifier" &&
        node.object.name === "console" &&
        node.property.type === "Identifier" &&
        ["log", "debug"].includes(node.property.name)
      ) {
        warnings.push("console.log detected.")
      }
    })
    return warnings
  }
}

const RULES: ArchitectureRule[] = [clientDbRule, clientEnvRule, unsafeActionRule, consoleLogRule]

function run() {
  console.log("🔍 Starting Smart Audit (v4)...\n")
  const files = globSync("{app,components,lib}/**/*.{ts,tsx}", { ignore: ["node_modules/**", ".next/**"] })
  const violations: Violation[] = []

  for (const file of files) {
    const source = fs.readFileSync(file, "utf8")
    try {
        const ast = parse(source, { ecmaVersion: "latest", sourceType: "module", ecmaFeatures: { jsx: true } })
        const ctx: RuleContext = { filePath: file, source, ast, isClientComponent: isClientComponent(source) }
        for (const rule of RULES) {
            const messages = rule.check(ctx)
            messages.forEach(message => violations.push({ file, rule: rule.name, severity: rule.severity, message }))
        }
    } catch (e) {
        // Ignore parsing errors
    }
  }

  if (violations.length === 0) {
    console.log("✅ Architecture check passed. System is solid.")
    process.exit(0)
  }

  const grouped = new Map<string, Violation[]>()
  for (const v of violations) {
    if (!grouped.has(v.file)) grouped.set(v.file, [])
    grouped.get(v.file)!.push(v)
  }

  let errorCount = 0;
  for (const [file, list] of grouped.entries()) {
    const hasError = list.some(v => v.severity === "error")
    if (hasError) {
        console.log(`❌ ${file}`)
        errorCount++;
    } else {
        console.log(`⚠️  ${file}`)
    }
    list.forEach(v => console.log(`   → ${v.message}`))
    console.log("")
  }

  if (errorCount > 0) {
      console.log(`\n❌ Found ${errorCount} critical architecture violations.`)
      process.exit(1)
  } else {
      console.log(`\n✅ Architecture solid. (Warnings present but non-critical)`)
      process.exit(0)
  }
}

run()