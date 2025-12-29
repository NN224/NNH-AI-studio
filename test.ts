/* test.ts - v3 (The Smartest Version) */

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

/* -----------------------------
   Helpers
--------------------------------*/

function isClientComponent(source: string) {
  return source.startsWith(`"use client"`) || source.startsWith(`'use client'`)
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

/* -----------------------------
   RULES
--------------------------------*/

// Rule: Warn if console.log is used anywhere (more pragmatic to catch leftover logs)
const consoleLogRule: ArchitectureRule = {
  name: "console-log",
  severity: "warning",
  check(ctx) {
    const warnings: string[] = []

    traverse(ctx.ast, node => {
      if (
        node.type === "MemberExpression" &&
        node.object.type === "Identifier" &&
        node.object.name === "console" &&
        node.property.type === "Identifier" &&
        node.property.name === "log"
      ) {
        warnings.push("console.log detected. Remove before production.")
      }
    })

    return warnings
  }
}

// Rule: Disallow direct imports of server-only modules in client components (pragmatic to prevent runtime errors)
const clientServerModuleRule: ArchitectureRule = {
  name: "client-server-module-import",
  severity: "error",
  check(ctx) {
    if (!ctx.isClientComponent) return []

    const errors: string[] = []

    traverse(ctx.ast, node => {
      if (
        node.type === "ImportDeclaration" &&
        typeof node.source.value === "string"
      ) {
        const importPath = node.source.value
        if (
          importPath.includes("/server") ||
          importPath.includes("/lib/db") ||
          importPath.includes("@/db") ||
          (importPath.includes("/actions/") && !importPath.includes(".safe"))
        ) {
          errors.push(
            `Client Component imports server-only module '${importPath}'. Use safe wrappers or API routes instead.`
          )
        }
      }
    })

    return errors
  }
}

// Rule: Disallow direct usage of AI SDK classes in any component (encourage usage of unified service layer)
const directAiSdkRule: ArchitectureRule = {
  name: "direct-ai-sdk-usage",
  severity: "error",
  check(ctx) {
    const errors: string[] = []

    traverse(ctx.ast, node => {
      if (
        node.type === "NewExpression" &&
        node.callee.type === "Identifier" &&
        ["OpenAI", "GoogleGenerativeAI", "Anthropic"].includes(node.callee.name)
      ) {
        errors.push(
          `Direct usage of ${node.callee.name} detected. Use unified AI service layer instead.`
        )
      }
    })

    return errors
  }
}

// Rule: Restrict process.env usage in client components to only NEXT_PUBLIC_ vars (pragmatic for safety)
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
          const varName = node.property.name
          if (!varName.startsWith("NEXT_PUBLIC_")) {
            errors.push(
              `process.env.${varName} is server-side only. Use NEXT_PUBLIC_ prefix for client access.`
            )
          }
        } else {
          errors.push(
            "Avoid dynamic process.env access in Client Components."
          )
        }
      }
    })

    return errors
  }
}

/* -----------------------------
   REGISTRY
--------------------------------*/

const RULES: ArchitectureRule[] = [
  consoleLogRule,
  clientServerModuleRule,
  directAiSdkRule,
  clientEnvRule
]

/* -----------------------------
   RUNNER
--------------------------------*/

function run() {
  const files = globSync("app/**/*.{ts,tsx}")

  const violations: Violation[] = []

  for (const file of files) {
    const source = fs.readFileSync(file, "utf8")

    const ast = parse(source, {
      ecmaVersion: "latest",
      sourceType: "module",
      ecmaFeatures: { jsx: true }
    })

    const ctx: RuleContext = {
      filePath: file,
      source,
      ast,
      isClientComponent: isClientComponent(source)
    }

    for (const rule of RULES) {
      const messages = rule.check(ctx)
      messages.forEach(message =>
        violations.push({
          file,
          rule: rule.name,
          severity: rule.severity,
          message
        })
      )
    }
  }

  /* -------- REPORT -------- */

  if (violations.length === 0) {
    console.log("✅ Architecture check passed")
    process.exit(0)
  }

  const grouped = new Map<
    string,
    {
      severity: Severity
      rules: Map<string, { message: string; count: number }>
    }
  >()

  for (const v of violations) {
    if (!grouped.has(v.file)) {
      grouped.set(v.file, {
        severity: v.severity,
        rules: new Map()
      })
    }

    const fileGroup = grouped.get(v.file)!
    const ruleKey = v.rule + v.message

    if (!fileGroup.rules.has(ruleKey)) {
      fileGroup.rules.set(ruleKey, {
        message: v.message,
        count: 1
      })
    } else {
      fileGroup.rules.get(ruleKey)!.count++
    }

    if (v.severity === "error") {
      fileGroup.severity = "error"
    }
  }

  for (const [file, data] of grouped.entries()) {
    const icon = data.severity === "error" ? "❌" : "⚠️"
    console.log(`${icon} ${file}`)

    for (const rule of data.rules.values()) {
      const suffix =
        rule.count > 1 ? ` (${rule.count} times)` : ""
      console.log(`   → ${rule.message}${suffix}`)
    }

    console.log("")
  }

  if (violations.some(v => v.severity === "error")) {
    process.exit(1)
  }
}

run()