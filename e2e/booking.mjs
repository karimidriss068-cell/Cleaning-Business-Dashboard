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
 *
 * Booking: /book stays closed until the prices are confirmed; the live quote matches the owner's prices; a booking
 * makes the customer, the home, a booked lead, the first visit and the schedule, and sends the customer to the
 * card page; a saved card confirms it; the cancellation policy must be accepted and is stored with its wording;
 * a zip outside the service area and a price that changed mid-booking are explained; nothing is trusted from the
 * browser; the page fits a phone.
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { chromium } from "playwright-core";
import { createClient } from "@supabase/supabase-js";

process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!url?.includes("lijsaulkeaqlriwqgxty")) throw new Error("refusing: .env.local isn't the cleaning project");
const PORT = 3182;
const TS_PORT = 3193;
const SALT = randomBytes(24).toString("hex");
const TS_SECRET = `ts-secret-${randomBytes(12).toString("hex")}`;
const PHONES = ["+13325550351", "+13325550352", "+13325550353"];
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

const { data: profileBefore } = await db.from("business_profile").select("service_zips, service_cities, commercial_enabled").single();
async function cleanBookingRows() {
  const { data: contacts } = await db.from("contacts").select("id").in("phone", PHONES);
  for (const c of contacts ?? []) {
    await db.from("bookings").delete().eq("contact_id", c.id);
    await db.from("jobs").delete().eq("contact_id", c.id);
    await db.from("job_series").delete().eq("contact_id", c.id);
    const { data: ls } = await db.from("leads").select("id").eq("contact_id", c.id);
    for (const l of ls ?? []) {
      await db.from("sync_queue").delete().eq("entity_type", "lead").eq("entity_id", l.id);
      await db.from("activities").delete().eq("lead_id", l.id);
      await db.from("leads").delete().eq("id", l.id);
    }
    await db.from("activities").delete().eq("contact_id", c.id);
    await db.from("properties").delete().eq("contact_id", c.id);
    await db.from("contacts").delete().eq("id", c.id);
  }
  await db.from("intake_hits").delete().gte("created_at", t0);
}
async function cleanup() {
  await cleanBookingRows();
  if (profileBefore) await db.from("business_profile").update(profileBefore).eq("id", true);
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

// A fake Turnstile, so the booking page and the server can be driven without the real service.
const fakeTs = createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    const form = new URLSearchParams(raw);
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ success: form.get("secret") === TS_SECRET && form.get("response") === "good-token" }));
  });
});
await new Promise((r) => fakeTs.listen(TS_PORT, "127.0.0.1", r));
const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
  env: { ...process.env, NEXT_PUBLIC_APP_URL: base, INTAKE_IP_SALT: SALT, TURNSTILE_SECRET_KEY: TS_SECRET, TURNSTILE_VERIFY_URL: `http://127.0.0.1:${TS_PORT}/siteverify`, NEXT_PUBLIC_TURNSTILE_SITE_KEY: "e2e-site-key" },
  stdio: "ignore",
});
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

  // ============================================================ booking
  const resetPrices = async (confirmed) => {
    await db.from("residential_pricing").update({ ...pricingBefore, confirmed_at: confirmed ? new Date().toISOString() : null }).eq("id", true);
    await db.from("residential_addons").delete().not("key", "in", `(${addonsBefore.map((a) => a.key).join(",")})`);
    for (const a of addonsBefore) await db.from("residential_addons").upsert(a);
  };
  const stub = (ctx) => ctx.route("https://challenges.cloudflare.com/**", (route) =>
    route.fulfill({ contentType: "application/javascript", body: `var cb;window.turnstile={render:function(el,o){cb=o.callback;setTimeout(function(){cb("good-token")},50);return "w1"},reset:function(){setTimeout(function(){cb("good-token")},50)}};` }));
  await db.from("business_profile").update({ service_zips: [], service_cities: [] }).eq("id", true);
  const anon = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
  await stub(anon);
  const pg = await anon.newPage();
  pg.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));

  // closed until the prices are confirmed
  await resetPrices(false);
  await pg.goto(`${base}/book`, { waitUntil: "networkidle" });
  check("booking is closed while the prices are placeholders", (await pg.getByTestId("booking-closed").count()) === 1 && (await pg.getByTestId("book").count()) === 0);
  const closed = await fetch(`${base}/api/public/bookings`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({}) });
  check("and the booking endpoint doesn't take anything either", closed.status === 400 || closed.status === 503);

  // open: the live quote is the owner's price
  await resetPrices(true);
  await pg.goto(`${base}/book`, { waitUntil: "networkidle" });
  check("the page opens once the prices are confirmed", (await pg.getByTestId("book").count()) === 1);
  check("it asks for the home's size before it shows a price", (await pg.getByTestId("quote-empty").count()) === 1);
  await pg.getByTestId("sqft").fill("900");
  check("a standard one-time clean of 2 bed, 1 bath, 900 sq ft is $175", (await pg.getByTestId("quote-first").innerText()) === "$175");
  await pg.getByTestId("clean-type-deep").click();
  check("a deep clean is 1.5 times", (await pg.getByTestId("quote-first").innerText()) === "$262.50");
  await pg.getByTestId("clean-type-standard").click();
  await pg.getByTestId("frequency-weekly").click();
  await pg.getByTestId("addon-inside_oven").click();
  check("weekly takes 15% off every visit and the oven is extra on the first", (await pg.getByTestId("quote-first").innerText()) === "$183.75" && /Then \$148\.75 each visit/.test(await pg.getByTestId("quote-recurring").innerText()));
  check("the late-cancellation policy shows the fee and the hours", /\$40/.test(await pg.getByTestId("policy").innerText()) && /24 hours/.test(await pg.getByTestId("policy").innerText()));

  // the form explains what is missing
  await pg.getByTestId("book").click();
  check("empty details are explained next to their fields", (await pg.getByText("Please tell us your name").count()) === 1 && (await pg.getByText("Enter your street address").count()) === 1);
  await pg.getByTestId("window-12").click().catch(() => {});

  // a real booking
  const firstOpen = pg.locator('[data-testid^="day-"]').first();
  await firstOpen.click();
  await pg.locator('[data-testid^="window-"]:not([disabled])').first().click();
  await pg.getByTestId("name").fill("Bea Booker");
  await pg.getByTestId("phone").fill("(332) 555-0351");
  await pg.getByTestId("email").fill("e2e-booking-bea@example.com");
  await pg.getByTestId("address").fill("1 Test Way");
  await pg.getByTestId("zip").fill("12345");
  await pg.getByTestId("book").click();
  check("the cancellation policy has to be accepted", (await pg.getByText("Please agree to the cancellation policy to book").count()) === 1);
  await pg.getByTestId("terms").click();
  await pg.getByTestId("consent").click();
  await Promise.all([pg.waitForURL(/\/card\/[0-9a-f]{64}$/, { timeout: 30000 }), pg.getByTestId("book").click()]);
  check("a booking sends the customer to the card page", /\/card\/[0-9a-f]{64}$/.test(pg.url()));
  const { data: bk } = await db.from("bookings").select("*").eq("late_cancel_fee_cents", 4000).order("created_at", { ascending: false }).limit(1).single();
  check("the booking is waiting for a card, with the quote and the policy it was shown", bk.status === "awaiting_card" && bk.first_visit_cents === 18375 && bk.recurring_cents === 14875 && bk.cleaning_cents === 14875 && bk.addons_cents === 3500 && bk.frequency === "weekly" && /24 hours/.test(bk.terms_wording) && bk.terms_accepted_at && bk.minutes === 210, JSON.stringify({ s: bk.status, f: bk.first_visit_cents }));
  const { data: cust } = await db.from("contacts").select("id, phone, first_name, sms_consent").eq("id", bk.contact_id).single();
  const { data: job } = await db.from("jobs").select("price_cents, status, series_id, scheduled_start, scheduled_end").eq("id", bk.job_id).single();
  const { data: ser } = await db.from("job_series").select("recurrence_rule, price_cents").eq("id", bk.series_id).single();
  const { data: lead } = await db.from("leads").select("stage, service_type").eq("id", bk.lead_id).single();
  check("it made the customer, the first visit, the weekly schedule and a booked lead", cust.phone === "+13325550351" && cust.first_name === "Bea" && cust.sms_consent === true && job.price_cents === 18375 && job.status === "scheduled" && new Date(job.scheduled_end) - new Date(job.scheduled_start) === 210 * 60000 && ser.recurrence_rule === "FREQ=WEEKLY" && ser.price_cents === 14875 && lead.stage === "won" && lead.service_type === "recurring", JSON.stringify({ cust, job, ser, lead }));
  const { data: cr } = await db.from("card_requests").select("contact_id, used_at").eq("id", bk.card_request_id).single();
  check("a card request was made for the customer", cr.contact_id === bk.contact_id && cr.used_at === null);
  await db.from("payment_methods").insert({ contact_id: bk.contact_id, stripe_payment_method_id: "pm_e2e_booking", last4: "4242" });
  check("a saved card confirms the booking", (await db.from("bookings").select("status").eq("id", bk.id).single()).data.status === "confirmed");

  // the same person again: their card is on file, so it is confirmed at once
  const pg2 = await anon.newPage();
  await pg2.goto(`${base}/book`, { waitUntil: "networkidle" });
  await pg2.getByTestId("sqft").fill("900");
  await pg2.locator('[data-testid^="day-"]').nth(1).click();
  await pg2.locator('[data-testid^="window-"]:not([disabled])').last().click();
  await pg2.getByTestId("name").fill("Bea Booker");
  await pg2.getByTestId("phone").fill("(332) 555-0351");
  await pg2.getByTestId("address").fill("1 test way");
  await pg2.getByTestId("zip").fill("12345");
  await pg2.getByTestId("terms").click();
  await sleep(1700); // a form filled in under a second and a half is treated as a bot
  await pg2.getByTestId("book").click();
  await pg2.getByTestId("booking-done").waitFor({ timeout: 30000 });
  const two = (await db.from("bookings").select("status, contact_id, property_id, card_request_id").eq("contact_id", bk.contact_id).order("created_at")).data;
  check("a returning customer with a card is confirmed with no card step, at the same home", two.length === 2 && two[1].status === "confirmed" && two[1].card_request_id === null && two[1].property_id === two[0].property_id);
  await pg2.close();

  // outside the service area, and prices that changed while booking
  await db.from("business_profile").update({ service_zips: ["12345"] }).eq("id", true);
  const pg3 = await anon.newPage();
  await pg3.goto(`${base}/book`, { waitUntil: "networkidle" });
  await pg3.getByTestId("sqft").fill("900");
  await pg3.locator('[data-testid^="day-"]').nth(2).click();
  await pg3.locator('[data-testid^="window-"]:not([disabled])').first().click();
  await pg3.getByTestId("name").fill("Cy Away");
  await pg3.getByTestId("phone").fill("(332) 555-0352");
  await pg3.getByTestId("address").fill("9 Far Road");
  await pg3.getByTestId("zip").fill("99999");
  await pg3.getByTestId("terms").click();
  await sleep(1700);
  await pg3.getByTestId("book").click();
  await pg3.getByText("We don't clean in that zip code yet.").first().waitFor({ timeout: 15000 }).catch(async (e) => { console.log("DEBUG alerts:", JSON.stringify(await pg3.getByRole("alert").allInnerTexts())); throw e; });
  check("a zip outside the service area is explained and nothing is booked", !(await db.from("contacts").select("id").eq("phone", "+13325550352")).data?.length);
  await pg3.getByTestId("zip").fill("12345");
  await db.from("residential_pricing").update({ version: pricingBefore.version + 5 }).eq("id", true);
  await sleep(300);
  await pg3.getByTestId("book").click();
  await pg3.getByText("Our prices were just updated").first().waitFor({ timeout: 15000 });
  check("a price that changed while booking is refused, not charged", !(await db.from("contacts").select("id").eq("phone", "+13325550352")).data?.length);
  await pg3.close();

  // nothing is trusted from the browser
  await resetPrices(true);
  await db.from("business_profile").update({ service_zips: [] }).eq("id", true);
  const api = (body) => fetch(`${base}/api/public/bookings`, { method: "POST", headers: { "content-type": "application/json", "x-real-ip": "203.0.113.51" }, body: JSON.stringify(body) });
  const pickStart = new Date(Date.now() + 5 * 86400000);
  const api1 = await api({ price: 1, name: "X" });
  check("a request with a price in it is refused", api1.status === 400);
  const api2 = await api({ name: "Hal Hacker", phone: "(332) 555-0353", addressLine1: "1 Test Way", zip: "12345", beds: 2, bathsHalves: 2, sqft: 900, cleanType: "standard", frequency: "one_time", addonKeys: [], startAt: new Date(pickStart.setUTCMinutes(7, 0, 0)).toISOString(), pricingVersion: pricingBefore.version, acceptTerms: true, termsVersion: "2026-12-a", consent: false, elapsedMs: 9000, turnstileToken: "forged" });
  check("a forged security token is refused", api2.status === 403);
  check("neither stored anything", !(await db.from("contacts").select("id").eq("phone", "+13325550353")).data?.length);
  await anon.close();

  // a phone
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await stub(mctx);
  const mp = await mctx.newPage();
  await mp.goto(`${base}/book`, { waitUntil: "networkidle" });
  await mp.getByTestId("sqft").fill("900");
  check("no horizontal overflow on the booking page on a phone", !(await overflow(mp)));
  await mctx.close();
} finally {
  await browser?.close();
  server.kill();
  fakeTs.close();
  await cleanup();
}

const failed = results.filter((r) => !r.ok);
console.log(JSON.stringify(failed, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} checks passed${errors.length ? `; page errors: ${errors.join(" | ")}` : ""}`);
process.exit(failed.length || errors.length ? 1 : 0);
