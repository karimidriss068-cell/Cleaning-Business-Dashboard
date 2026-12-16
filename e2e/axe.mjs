/**
 * Accessibility sweep (axe-core) of the office screens in Crimson & Cream (light), Lacquer (dark) and Glass Cyan, at a
 * desktop and a phone width. Needs a build; signs in as a temporary owner it deletes. Fails on any serious or critical
 * finding (the contrast pairs themselves are covered by npm test and e2e:screens).
 *
 *   npm run build && npm run e2e:axe
 */
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { chromium } from "playwright-core";
import AxeBuilder from "@axe-core/playwright";
import { createClient } from "@supabase/supabase-js";

process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!url?.includes("lijsaulkeaqlriwqgxty")) throw new Error("refusing: .env.local isn't the cleaning project");
const PORT = 3188, base = `http://localhost:${PORT}`;
const db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const password = "Tmp-" + randomBytes(9).toString("hex");
const email = `seed+e2eaxe-${randomBytes(3).toString("hex")}@example.com`;
const ROUTES = ["/command-center", "/leads", "/schedule", "/crews", "/invoices", "/payouts", "/growth", "/board", "/settings", "/settings/appearance"];
const LOOKS = [["crimson", "light", "Crimson & Cream"], ["crimson", "dark", "Lacquer"], ["glass-cyan-dark", "dark", "Glass Cyan"]];
const SIZES = [[1440, 900], [390, 844]];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn("npx", ["next", "start", "-p", String(PORT)], { env: { ...process.env, NEXT_PUBLIC_APP_URL: base }, stdio: "ignore" });
for (let i = 0; i < 60; i++) { if (await fetch(`${base}/login`).then((r) => r.ok).catch(() => false)) break; await sleep(1000); }
const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
if (error) throw error;
const id = data.user.id;
const findings = [];
let scans = 0;
try {
  await db.from("profiles").insert({ user_id: id, role: "owner", full_name: "E2E axe", is_active: true });
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  for (const [dir, theme, name] of LOOKS) {
    await db.from("user_preferences").upsert({ user_id: id, direction: dir, theme });
    for (const [w, h] of SIZES) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      await ctx.addCookies([{ name: "kc-direction", value: dir, url: base }]);
      const page = await ctx.newPage();
      await page.goto(`${base}/login`, { waitUntil: "networkidle" });
      await page.fill("#email", email); await page.fill("#password", password); await page.keyboard.press("Enter");
      await page.waitForURL(/command-center/, { timeout: 40000 });
      for (const route of ROUTES) {
        await page.goto(base + route, { waitUntil: "networkidle" });
        await page.waitForTimeout(1800); // let the entrance animations finish so colours are final
        // the Roast Room's own page is the owner's app: only the shell around it is ours to fix
        const builder = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]);
        if (route === "/board") builder.exclude("iframe");
        const r = await builder.analyze();
        scans++;
        for (const v of r.violations.filter((x) => x.impact === "serious" || x.impact === "critical")) {
          findings.push(`${name} ${w}px ${route}: ${v.id} (${v.impact}) x${v.nodes.length} ${v.nodes[0]?.target?.join(" ")}`);
        }
      }
      await ctx.close();
    }
  }
  await browser.close();
} finally {
  await db.from("user_preferences").delete().eq("user_id", id);
  await db.from("profiles").delete().eq("user_id", id);
  await db.auth.admin.deleteUser(id);
  server.kill();
}
for (const f of [...new Set(findings)]) console.log("FAIL", f);
console.log(`\n${scans} pages scanned, ${new Set(findings).size} serious or critical findings`);
process.exit(findings.length ? 1 : 0);
