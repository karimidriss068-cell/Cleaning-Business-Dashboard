/**
 * Home cleaning prices and online booking end-to-end test. Needs a build, no logins: it starts the app, signs in as
 * temporary owner, staff and cleaner users, and puts every row and setting back (the script refuses any project but
 * the cleaning one).
 *
 *   npm run build && npm run e2e:booking
 *
 * Prices: the Settings link and page are for owner/admin only, placeholders are flagged until the first save, a
 * save bumps the version and is logged, bad numbers are explained next to their fields and change nothing, a stale
 * save is refused, add-ons can be added, turned off and removed, staff read but cannot change, cleaners see nothing.
 */
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { chromium } from "playwright-core";
import { createClient } from "@supabase/supabase-js";

process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!url?.includes("lijsaulkeaqlriwqgxty")) throw new Error("refusing: .env.local isn't the cleaning project");
const PORT = 3182;
const base = `http://localhost:${PORT}`;
const db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: Boolean(ok), detail: String(detail).slice(0, 300) });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = new Date().toISOString();
const password = "Tmp-" + randomBytes(9).toString("hex");
const users = [];

// What to put back at the end.
const { data: pricingBefore } = await db.from("residential_pricing").select("*").single();
const { data: addonsBefore } = await db.from("residential_addons").select("*");

async function cleanup() {
  if (pricingBefore) await db.from("residential_pricing").update(pricingBefore).eq("id", true);
  if (addonsBefore) {
    const keep = addonsBefore.map((a) => a.key);
    if (keep.length) await db.from("residential_addons").delete().not("key", "in", `(${keep.join(",")})`);
    for (const a of addonsBefore) await db.from("residential_addons").upsert(a);
  }
  await db.from("finance_log").delete().eq("entity", "pricing").gte("occurred_at", t0);
  for (const u of users) {
    await db.from("profiles").delete().eq("user_id", u.id);
    await db.auth.admin.deleteUser(u.id);
  }
  users.length = 0;
}

const server = spawn("npx", ["next", "start", "-p", String(PORT)], { env: { ...process.env, NEXT_PUBLIC_APP_URL: base }, stdio: "ignore" });
for (let i = 0; i < 60; i++) {
  if (await fetch(`${base}/login`).then((r) => r.ok).catch(() => false)) break;
  await sleep(1000);
}

let browser = null;
const errors = [];
try {
  const make = async (role, extra = {}) => {
    const email = `seed+e2ebooking-${role}-${randomBytes(3).toString("hex")}@example.com`;
    const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    users.push(data.user);
    const { error: pe } = await db.from("profiles").insert({ user_id: data.user.id, role, full_name: `E2E ${role}`, is_active: true, ...extra });
    if (pe) throw pe;
    return { id: data.user.id, email };
  };
  const owner = await make("owner");
  const staff = await make("staff");
  const { data: sub } = await db.from("subcontractors").insert({ display_name: "E2E Booking Cleaner", pay_rate_bps: 4000, status: "active" }).select("id").single();
  const cleaner = await make("subcontractor", { subcontractor_id: sub.id });

  browser = await chromium.launch({ channel: "chrome", headless: true });
  const signIn = async (ctx, who, landing) => {
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
    await page.goto(`${base}/login`, { waitUntil: "networkidle" });
    await page.fill("#email", who.email);
    await page.fill("#password", password);
    await page.click('button[type="submit"]');
    await page.waitForURL(landing, { timeout: 25000 });
    return page;
  };
  const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);

  // ============================================================ prices
  await db.from("residential_pricing").update({ confirmed_at: null }).eq("id", true);
  const octx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const op = await signIn(octx, owner, /command-center/);
  await op.goto(`${base}/settings`, { waitUntil: "networkidle" });
  check("the owner sees a Home cleaning prices link in Settings", (await op.getByRole("link", { name: /Home cleaning prices/ }).count()) === 1);
  await op.goto(`${base}/settings/home-pricing`, { waitUntil: "networkidle" });
  check("the page loads with its heading", (await op.locator("h1").innerText()) === "Home cleaning prices");
  check("placeholder prices are flagged until the first save", await op.getByTestId("home-pricing-placeholder-note").isVisible());
  check("the clean-type multipliers start at standard 1x, deep 1.5x, move-out 1.75x, post-renovation 2x", (await op.inputValue("#hp-standardBps")) === "100" && (await op.inputValue("#hp-deepBps")) === "150" && (await op.inputValue("#hp-moveOutBps")) === "175" && (await op.inputValue("#hp-postRenovationBps")) === "200");
  check("the late-cancellation fee starts at $40 inside 24 hours", (await op.inputValue("#hp-lateCancelFeeCents")) === "40" && (await op.inputValue("#hp-lateCancelHours")) === "24");

  // bad input is explained next to the field and changes nothing
  const v0 = (await db.from("residential_pricing").select("version, base_cents").single()).data;
  await op.fill("#hp-baseCents", "abc");
  await op.fill("#hp-deepBps", "5");
  await op.getByTestId("save-home-pricing").click();
  check("a bad dollar amount is explained next to its field", /Enter dollars/.test(await op.locator("#hp-baseCents-h").innerText()));
  await op.fill("#hp-baseCents", "70");
  await op.getByTestId("save-home-pricing").click();
  check("a multiplier below 50% is explained too", /Between 50% and 500%/.test(await op.locator("#hp-deepBps-h").innerText()));
  const same = (await db.from("residential_pricing").select("version, base_cents").single()).data;
  check("nothing was saved by bad input", same.version === v0.version && same.base_cents === v0.base_cents);

  // a good save bumps the version, is logged and confirms the prices
  await op.fill("#hp-deepBps", "160");
  await op.fill("#hp-lateCancelFeeCents", "45");
  await op.getByTestId("save-home-pricing").click();
  await op.getByText("Home cleaning prices saved").waitFor({ timeout: 15000 });
  const saved = (await db.from("residential_pricing").select("*").single()).data;
  check("saved in cents and basis points, version bumped, confirmed", saved.base_cents === 7000 && saved.deep_bps === 16000 && saved.late_cancel_fee_cents === 4500 && saved.version === v0.version + 1 && saved.confirmed_at !== null, JSON.stringify(saved).slice(0, 200));
  const { count: logged } = await db.from("finance_log").select("id", { count: "exact", head: true }).eq("entity", "pricing").eq("action", "home_prices_saved").eq("actor_user_id", owner.id).gte("occurred_at", t0);
  check("the save is logged", logged === 1);
  await op.reload({ waitUntil: "networkidle" });
  check("the placeholder note is gone once confirmed", (await op.getByTestId("home-pricing-placeholder-note").count()) === 0);

  // add-ons: add, turn off, remove
  const before = (await db.from("residential_addons").select("key")).data.length;
  await op.getByTestId("home-add-addon").click();
  await op.locator('[id^="hp-ao-label-"]').last().fill("Balcony sweep");
  await op.locator('[id^="hp-ao-price-"]').last().fill("15");
  await op.getByTestId("save-home-pricing").click();
  await op.getByText("Home cleaning prices saved").first().waitFor({ timeout: 15000 });
  const added = (await db.from("residential_addons").select("*").eq("label", "Balcony sweep")).data;
  check("a new add-on is saved with its price in cents", added.length === 1 && added[0].price_cents === 1500 && added[0].active === true);
  await op.reload({ waitUntil: "networkidle" });
  await op.getByRole("button", { name: "Remove Balcony sweep" }).click();
  await op.getByRole("checkbox", { name: "Offered" }).first().click();
  await op.getByTestId("save-home-pricing").click();
  await op.getByText("Home cleaning prices saved").first().waitFor({ timeout: 15000 });
  const after = (await db.from("residential_addons").select("*").order("sort_order")).data;
  check("a removed add-on is gone and an unticked one is kept but not offered", after.length === before && after[0].active === false, JSON.stringify(after.map((a) => [a.key, a.active])));

  // a stale save is refused
  const db2 = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  await db2.auth.signInWithPassword({ email: owner.email, password });
  const stale = await db2.rpc("save_home_pricing", { p_expected_version: 1, p_rules: {} });
  check("a save against an old version is refused", stale.error?.code === "KC001" || stale.error?.code === "KC005", JSON.stringify(stale.error));

  await op.setViewportSize({ width: 390, height: 844 });
  await op.goto(`${base}/settings/home-pricing`, { waitUntil: "networkidle" });
  check("no horizontal overflow on a phone", !(await overflow(op)));
  await octx.close();

  // staff read but cannot change; cleaners see nothing
  const sctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const sp = await signIn(sctx, staff, /command-center/);
  await sp.goto(`${base}/settings`, { waitUntil: "networkidle" });
  check("staff see no Home cleaning prices link", (await sp.getByRole("link", { name: /Home cleaning prices/ }).count()) === 0);
  await sp.goto(`${base}/settings/home-pricing`);
  await sp.waitForURL(/\/settings$/, { timeout: 10000 }).catch(() => {});
  check("staff opening the page are sent back to Settings", new URL(sp.url()).pathname === "/settings");
  const sdb = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  await sdb.auth.signInWithPassword({ email: staff.email, password });
  const snap = await sdb.rpc("home_pricing_snapshot");
  const staffSave = await sdb.rpc("save_home_pricing", { p_expected_version: saved.version, p_rules: {} });
  check("staff read the prices through the API but cannot save", !!snap.data?.baseCents && !!staffSave.error);
  await sctx.close();
  const cdb = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  await cdb.auth.signInWithPassword({ email: cleaner.email, password });
  const csnap = await cdb.rpc("home_pricing_snapshot");
  const crows = await cdb.from("residential_pricing").select("id");
  check("a cleaner gets no prices", csnap.data === null && (crows.data ?? []).length === 0);
} finally {
  await browser?.close();
  server.kill();
  await cleanup();
}

const failed = results.filter((r) => !r.ok);
console.log(JSON.stringify(failed, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} checks passed${errors.length ? `; page errors: ${errors.join(" | ")}` : ""}`);
process.exit(failed.length || errors.length ? 1 : 0);
