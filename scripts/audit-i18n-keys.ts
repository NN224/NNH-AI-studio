#!/usr/bin/env npx tsx
/**
 * Audit i18n keys: check that translation keys used in a directory exist in messages.
 * Use before release to catch missing keys (e.g. insights, overview_page).
 *
 * By default, a key is "found" if it exists in the given namespace OR in any other namespace
 * (so directories that use multiple namespaces, e.g. overview with ai_learning, daily_brief,
 * don't get false "missing" for keys that live in another namespace). Use --strict to require
 * the key to exist only in the given namespace.
 *
 * Usage:
 *   npx tsx scripts/audit-i18n-keys.ts insights app/\(dashboard\)/dashboard/locations/\[id\]/insights
 *   npx tsx scripts/audit-i18n-keys.ts overview_page app/\(dashboard\)/dashboard/locations/\[id\]/overview
 *   npx tsx scripts/audit-i18n-keys.ts overview_page app/.../overview --strict  # require key in overview_page only
 *   npx tsx scripts/audit-i18n-keys.ts insights   # only validates messages/en.json has namespace; no scan
 */

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { logError } from "@/lib/logger";

const argv = process.argv.slice(2);
const strict = argv.includes("--strict");
const NAMESPACE = argv.find((a) => !a.startsWith("--")) ?? "insights";
const SCAN_DIR = argv.filter((a) => !a.startsWith("--"))[1] ?? null;

type MessagesTree = Record<string, unknown>;

function loadMessages(path: string): MessagesTree {
  try {
    const raw = readFileSync(path, "utf-8");
    return JSON.parse(raw) as MessagesTree;
  } catch (err) {
    logError(
      `[audit-i18n] Failed to load messages file at ${path}:`,
      err instanceof Error ? err.message : String(err),
    );
    throw err;
  }
}

function getNested(obj: MessagesTree, path: string): unknown {
  const parts = path.split(".");
  let current: unknown = obj;
  for (const part of parts) {
    if (current == null || typeof current !== "object") return undefined;
    // Prevent prototype pollution by checking own property
    if (!Object.hasOwn(current as Record<string, unknown>, part)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function hasKeyInNamespace(
  messages: MessagesTree,
  namespace: string,
  key: string,
): boolean {
  const ns = messages[namespace];
  if (ns == null || typeof ns !== "object") return false;
  return getNested(ns as MessagesTree, key) !== undefined;
}

function hasKeyInAnyNamespace(messages: MessagesTree, key: string): boolean {
  for (const ns of Object.keys(messages)) {
    if (hasKeyInNamespace(messages, ns, key)) return true;
  }
  return false;
}

/**
 * Pattern to match t("key") calls.
 * Limitations: Does not detect aliased functions (e.g. const translate = t; translate("key")),
 * destructured usage (e.g. const {t} = useTranslations(); t("key") in different scope),
 * or dynamic keys (e.g. t(variable), t(`prefix.${id}`)).
 */
const T_PATTERN = /\bt\s*\(\s*["'`]([^"'`]+)["'`]/g;

function extractKeysFromContent(content: string): Set<string> {
  const keys = new Set<string>();
  for (const m of content.matchAll(T_PATTERN)) {
    const key = m[1];
    if (key.includes("${")) continue; // skip interpolated template literals
    if (key.length >= 2 && /[a-zA-Z_]/.test(key)) keys.add(key);
  }
  return keys;
}

function* walkFiles(dir: string, ext: string[]): Generator<string> {
  try {
    const entries = readdirSync(dir, { withFileTypes: true });
    for (const e of entries) {
      const full = join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name === "node_modules" || e.name === ".git") continue;
        yield* walkFiles(full, ext);
      } else if (e.isFile() && ext.some((x) => e.name.endsWith(x))) {
        yield full;
      }
    }
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? (err as NodeJS.ErrnoException).code
        : undefined;
    if (code !== "ENOENT") {
      throw err;
    }
    console.debug("[audit-i18n] Skipped directory (not found):", dir);
  }
}

function collectKeysFromDir(rootDir: string): Set<string> {
  const all = new Set<string>();
  const root = join(process.cwd(), rootDir);
  for (const file of walkFiles(root, [".tsx", ".ts"])) {
    try {
      const content = readFileSync(file, "utf-8");
      for (const key of extractKeysFromContent(content)) {
        all.add(key);
      }
    } catch (err) {
      // Use separate arguments to avoid format string injection
      console.warn(
        "[audit-i18n] Skipping file due to read error:",
        file,
        err instanceof Error ? err.message : String(err),
      );
    }
  }
  return all;
}

function main(): number {
  const localeFiles = ["en.json", "ar.json"];
  let anyFailed = false;

  for (const localeFile of localeFiles) {
    const messagesPath = join(process.cwd(), "messages", localeFile);
    try {
      const messages = loadMessages(messagesPath);
      if (SCAN_DIR) {
        const keys = collectKeysFromDir(SCAN_DIR);
        const missing: string[] = [];
        const checkExists = strict
          ? (key: string) => hasKeyInNamespace(messages, NAMESPACE, key)
          : (key: string) => hasKeyInAnyNamespace(messages, key);
        for (const key of keys) {
          if (!checkExists(key)) {
            missing.push(key);
          }
        }
        if (missing.length > 0) {
          logError(
            `[audit-i18n] ${strict ? `Namespace "${NAMESPACE}"` : "messages"} missing ${missing.length} key(s) in ${localeFile}:`,
          );
          for (const k of missing.sort()) {
            logError(`  - ${k}`);
          }
          anyFailed = true;
        } else {
          console.log(
            `[audit-i18n] OK: ${keys.size} key(s) found${strict ? ` under "${NAMESPACE}"` : " in messages"} (${SCAN_DIR}) for ${localeFile}`,
          );
        }
      } else {
        const ns = messages[NAMESPACE];
        if (ns == null || typeof ns !== "object") {
          logError(
            `[audit-i18n] Namespace "${NAMESPACE}" not found in ${localeFile}`,
          );
          anyFailed = true;
        } else {
          console.log(
            `[audit-i18n] Namespace "${NAMESPACE}" exists in ${localeFile}`,
          );
        }
      }
    } catch (err) {
      anyFailed = true;
    }
  }

  return anyFailed ? 1 : 0;
}

process.exit(main());
