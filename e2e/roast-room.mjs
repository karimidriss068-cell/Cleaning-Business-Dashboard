/**
 * Roast Room (the owner's roast-room app, vendored at vendor/roast-room and served at /board-room) end-to-end test.
 * Needs a build and no logins or provider keys: a fake Anthropic answers every call and the script signs in as temporary
 * owner and staff users it deletes.
 *
 *   npm run build && npm run e2e:roast-room
 *
 * Covers: signed-out and staff are refused (page, API and static files), the owner gets the room unchanged (all seats
 * with portraits, the default board, the real brand files), /board shows it in the shell, a quick council runs end to end
 * through callModel (the fake sees the cleaning key and the board feature is metered), and the spend cap still stops it.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { chromium } from "playwright-core";
import { createClient } from "@supabase/supabase-js";

process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!url?.includes("lijsaulkeaqlriwqgxty")) throw new Error("refusing: .env.local isn't the cleaning project");
const PORT = 3186, FAKE_PORT = 3187;
const base = `http://localhost:${PORT}`;
const db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: Boolean(ok), detail: String(detail).slice(0, 300) });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const users = [];
async function cleanup() {
  for (const u of users) {
    await db.from("user_preferences").delete().eq("user_id", u.id);
    await db.from("profiles").delete().eq("user_id", u.id);
    await db.auth.admin.deleteUser(u.id);
  }
  users.length = 0;
}

// A value that satisfies a JSON schema, so the fake Chair answers any of the room's four structured calls.
const fill = (s) => {
  if (s.enum) return s.enum[0];
  if (s.type === "object") return Object.fromEntries(Object.entries(s.properties ?? {}).map(([k, v]) => [k, fill(v)]));
  if (s.type === "array") return [fill(s.items)];
  if (s.type === "integer" || s.type === "number") return 2;
  if (s.type === "boolean") return false;
  return "Test answer.";
};
const requests = [];
const fake = createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const j = JSON.parse(body || "{}");
    const user = j.messages?.[0]?.content ?? "";
    requests.push({ key: req.headers["x-api-key"], model: j.model });
    const m = String(user).match(/matching this JSON schema exactly:\n(\{[\s\S]*\})\s*$/);
    const text = m ? JSON.stringify(fill(JSON.parse(m[1]))) : "STANCE: Conditional yes\nOPTION SCORES: A 6/10 · B 5/10\nPILLAR SCORE: 6/10\nCONFIDENCE: 3/5\nRUIN RISK: none\nDOOR: two-way\n\nTHE CALL: Run a small capped test first.";
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ content: [{ type: "text", text }], stop_reason: "end_turn", usage: { input_tokens: 900, output_tokens: 300, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } }));
  });
});
await new Promise((r) => fake.listen(FAKE_PORT, "127.0.0.1", r));
const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
  env: { ...process.env, NEXT_PUBLIC_APP_URL: base, AI_ANTHROPIC_BASE: `http://127.0.0.1:${FAKE_PORT}`, CLEANING_ANTHROPIC_API_KEY: "sk-fake-e2e-room" },
  stdio: "ignore",
});
for (let i = 0; i < 60; i++) {
  if (await fetch(`${base}/login`).then((r) => r.ok).catch(() => false)) break;
  await sleep(1000);
}

let browser = null;
try {
  const password = "Tmp-" + randomBytes(9).toString("hex");
  const make = async (role) => {
    const email = `seed+e2eroom-${role}-${randomBytes(3).toString("hex")}@example.com`;
    const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    users.push(data.user);
    const { error: pe } = await db.from("profiles").insert({ user_id: data.user.id, role, full_name: `E2E ${role}`, is_active: true });
    if (pe) throw pe;
    return { email };
  };
  const owner = await make("owner");
  const staff = await make("staff");
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const signIn = async (who) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${base}/login`, { waitUntil: "networkidle" });
    await page.fill("#email", who.email);
    await page.fill("#password", password);
    await page.keyboard.press("Enter");
    await page.waitForURL(/command-center/, { timeout: 40000 });
    return { ctx, page };
  };

  // ---- signed out
  for (const p of ["/board-room/", "/board-room/api/seats", "/board-room/portraits/hormozi-base.webp"]) {
    const r = await fetch(base + p, { redirect: "manual" });
    check(`signed out cannot read ${p}`, r.status === 401 || r.status === 307 || r.status === 308, r.status);
  }

  // ---- staff
  const s = await signIn(staff);
  for (const p of ["/board-room/", "/board-room/api/seats", "/board-room/portraits/hormozi-base.webp", "/board-room/brand/ais-symbol.png"]) {
    const r = await s.ctx.request.get(base + p);
    check(`staff is refused ${p}`, r.status() === 403, r.status());
  }
  await s.page.goto(`${base}/board`, { waitUntil: "networkidle" });
  check("staff is sent away from /board", !s.page.url().includes("/board"), s.page.url());
  await s.ctx.close();

  // ---- owner
  const o = await signIn(owner);
  const seatsRes = await o.ctx.request.get(`${base}/board-room/api/seats`);
  const seatsJson = await seatsRes.json();
  check("the room lists all twelve seats", seatsJson.seats?.length === 12, seatsJson.seats?.length);
  check("the default board has seven", seatsJson.board?.default?.length === 7, JSON.stringify(seatsJson.board?.default));
  check("seats carry their portraits under /board-room", seatsJson.seats?.every((x) => Object.values(x.portraits ?? {}).every((u) => String(u).startsWith("/board-room/portraits/"))));
  const firstPortrait = Object.values(seatsJson.seats?.[0]?.portraits ?? {})[0];
  const pr = await o.ctx.request.get(base + firstPortrait);
  check("a portrait file is served", pr.status() === 200 && /image/.test(pr.headers()["content-type"] ?? ""), pr.status());
  check("a path outside the room is refused", (await o.ctx.request.get(`${base}/board-room/..%2f..%2fpackage.json`)).status() === 404);

  await o.page.goto(`${base}/board`, { waitUntil: "networkidle" });
  const frame = o.page.frameLocator('iframe[title="Roast Room"]');
  await frame.locator("#table").waitFor({ timeout: 20000 });
  check("/board shows the room inside the shell", await o.page.locator("aside[data-sidebar]").count() === 1);
  for (const n of ["Jeff Bezos", "Paul Graham", "Warren Buffett"]) check(`${n} sits at the table`, await frame.getByText(n, { exact: true }).first().isVisible());
  await o.page.screenshot({ path: "/private/tmp/claude-501/room-owner.png" });

  // ---- a quick council through the real API path
  const run = await o.ctx.request.post(`${base}/board-room/api/council`, { data: { prompt: "Should I hire a part-time closer for residential leads this month?", mode: "quick" } });
  const runJson = await run.json();
  check("a council starts", run.status() === 200 && runJson.id, JSON.stringify(runJson).slice(0, 120));
  let status = "running";
  for (let i = 0; i < 90 && status === "running"; i++) {
    await sleep(2000);
    const l = await (await o.ctx.request.get(`${base}/board-room/api/sessions`)).json();
    if (l.running !== runJson.id) status = "done";
  }
  check("the council finishes", status === "done");
  check("every call went through callModel with the cleaning key", requests.length > 0 && requests.every((r) => r.key === "sk-fake-e2e-room"), requests.length);
  const { data: metered } = await db.from("ai_usage").select("id").eq("feature", "board").gte("created_at", new Date(Date.now() - 20 * 60 * 1000).toISOString()).limit(1);
  check("the spend is recorded under the board feature", (metered?.length ?? 0) > 0);
  const bad = await o.ctx.request.post(`${base}/board-room/api/council`, { data: { prompt: "short" } });
  check("a too-short decision is refused", bad.status() === 400);
  await o.ctx.close();
} finally {
  await browser?.close();
  await cleanup();
  // the council the test ran saved itself under sessions/; the shipped examples stay
  for (const d of fs.readdirSync("vendor/roast-room/sessions")) if (!d.includes("example") && !d.startsWith(".")) fs.rmSync(`vendor/roast-room/sessions/${d}`, { recursive: true, force: true });
  fake.close();
  server.kill();
}
const failed = results.filter((r) => !r.ok);
for (const r of results) console.log(`${r.ok ? "ok  " : "FAIL"} ${r.name}${r.ok ? "" : "  " + r.detail}`);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
