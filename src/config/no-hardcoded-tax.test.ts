import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Sales tax is a setting the owner fills in for where they work. No code may carry a rate of its own.
// (Tests and the generated database types are skipped: fixtures need numbers.)
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

describe("sales tax", () => {
  it("has no rate written into code", () => {
    const hits = files(join(process.cwd(), "src"))
      .filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.tsx?$/.test(f) && !f.endsWith("database.types.ts"))
      .filter((f) => /88750|8\.875/.test(readFileSync(f, "utf8")));
    expect(hits).toEqual([]);
  });
});
