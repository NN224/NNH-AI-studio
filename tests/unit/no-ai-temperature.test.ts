import { describe, expect, it } from "@jest/globals";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Claude Haiku 5.5 rejects `temperature`; any call that sends it fails and
// silently falls back to template replies.
const ROOTS = ["app", "lib", "components"];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe("AI calls", () => {
  it("never pass a temperature setting", () => {
    const offenders = ROOTS.flatMap(sourceFiles).filter((file) =>
      /^\s*temperature\s*:/m.test(readFileSync(file, "utf8")),
    );
    expect(offenders).toEqual([]);
  });
});
