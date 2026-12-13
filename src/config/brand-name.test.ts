import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { brand } from "@/config/brand";

// The business name comes from brand.ts only. A leftover copy of an old name in code, a page title, a print
// page or a public form would show customers the wrong business, so this scans for the old names.
// Capital K only: lowercase "keystone" in comments is the arch-shaped logo mark and a design folder name, not the brand.
const OLD_NAMES = [/Keystone/];
const roots = ["src", "public"];
const skip = new Set(["node_modules", ".next"]);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    if (skip.has(f)) return [];
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

describe("business name", () => {
  it("is MAKI Clean", () => {
    expect(brand.name).toBe("MAKI Clean");
    expect(brand.shortName).toBe("MAKI Clean");
  });
  it("has no old brand name left in src or public", () => {
    const hits = roots.flatMap((r) => files(join(process.cwd(), r))).filter((f) => !f.endsWith("brand-name.test.ts") && /\.(ts|tsx|js|css|json|html|svg|txt|md)$/.test(f) && OLD_NAMES.some((re) => re.test(readFileSync(f, "utf8"))));
    expect(hits).toEqual([]);
  });
});
