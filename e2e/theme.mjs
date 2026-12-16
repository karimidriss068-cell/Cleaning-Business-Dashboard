/**
 * Crimson & Cream end-to-end test. Needs a build, no logins: it starts the app and signs in as temporary owner and
 * staff users (the script refuses any project but the cleaning one).
 *
 *   npm run build && npm run e2e:theme
 *
 * A member with no saved choice gets Crimson & Cream in the light theme, already on the first paint (no flash);
 * the sidebar is the oxblood ground with a gold marker and the logo on a cream plate; the header is a solid cream
 * surface with a breadcrumb; the command palette sits on lacquer; Lacquer (dark) saves and survives a reload;
 * Glass Cyan still works beside it (its sidebar is not oxblood and its marker is its own accent); the tokens page
 * shows both themes with every pair passing and is for owner/admin only; and a phone gets the bottom bar with no
 * overflow.
 */
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { chromium } from "playwright-core";
import { createClient } from "@supabase/supabase-js";

process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!url?.includes("lijsaulkeaqlriwqgxty")) throw new Error("refusing: .env.local isn't the cleaning project");
const PORT = 3183;
const base = `http://localhost:${PORT}`;
const db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: Boolean(ok), detail: String(detail).slice(0, 300) });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const password = "Tmp-" + randomBytes(9).toString("hex");
const users = [];
const rgb = (hex) => { const [r, g, b] = hex.replace("#", "").match(/../g).map((x) => parseInt(x, 16)); return `rgb(${r}, ${g}, ${b})`; };

async function cleanup() {
  for (const u of users) {
    await db.from("user_preferences").delete().eq("user_id", u.id);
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
  const make = async (role) => {
    const email = `seed+e2etheme-${role}-${randomBytes(3).toString("hex")}@example.com`;
    const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    users.push(data.user);
    const { error: pe } = await db.from("profiles").insert({ user_id: data.user.id, role, full_name: `E2E ${role}`, is_active: true });
    if (pe) throw pe;
    return { id: data.user.id, email };
  };
  const owner = await make("owner");
  const staff = await make("staff");
  browser = await chromium.launch({ channel: "chrome", headless: true });

  // ---- first paint: the signed-out page already carries the default look, before any script runs
  const html = await (await fetch(`${base}/login`)).text();
  check("the server renders Crimson & Cream into the page itself (no flash)", /data-direction="crimson"/.test(html) && !/class="[^"]*\bdark\b/.test(html.match(/<html[^>]*>/)?.[0] ?? ""));
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  // Read as soon as the document has been parsed, which is before the first paint and before any app script has run.
  await ctx.addInitScript(() => { document.addEventListener("DOMContentLoaded", () => { const h = document.documentElement; window.__first = { d: h.getAttribute("data-direction"), dark: h.classList.contains("dark") }; }, { once: true }); });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
  await page.goto(`${base}/login`, { waitUntil: "networkidle" });
  const first = await page.evaluate(() => window.__first);
  check("at the first moment a script can run it is already crimson and light", first.d === "crimson" && first.dark === false, JSON.stringify(first));
  await page.fill("#email", owner.email);
  await page.fill("#password", password);
  await page.click('button[type="submit"]');
  await page.waitForURL(/command-center/, { timeout: 25000 });
  await page.goto(`${base}/leads`, { waitUntil: "networkidle" });
  const html1 = page.locator("html");
  check("a member with no saved choice gets Crimson & Cream in the light theme", (await html1.getAttribute("data-direction")) === "crimson" && !(await html1.evaluate((h) => h.classList.contains("dark"))));

  // Colours computed from color-mix come back as oklab(); a canvas pixel turns any of them into plain rgb.
  const toRgb = (c) => page.evaluate((v) => { const k = document.createElement("canvas"); k.width = k.height = 1; const g = k.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 1, 1); g.fillStyle = v; g.fillRect(0, 0, 1, 1); const [r, gg, b, a] = g.getImageData(0, 0, 1, 1).data; return a === 255 ? `rgb(${r}, ${gg}, ${b})` : `rgba(${r}, ${gg}, ${b}, ${a})`; }, c);
  const css = async (sel, prop) => { const v = await page.locator(sel).first().evaluate((el, p) => getComputedStyle(el)[p], prop); return /color|background/i.test(prop) ? toRgb(v) : v; };
  check("the sidebar is the oxblood ground", (await css("aside[data-sidebar]", "backgroundColor")) === rgb("#5E0F1B"), await css("aside[data-sidebar]", "backgroundColor"));
  check("sidebar links are cream", (await css('aside[data-sidebar] a[aria-current="page"]', "color")) === rgb("#F3EBDD"), await css('aside[data-sidebar] a[aria-current="page"]', "color"));
  check("the active item has a 3px gold marker on a lacquer ground", (await css('[data-testid="nav-marker"]', "backgroundColor")) === rgb("#FFD694") && (await css('[data-testid="nav-marker"]', "width")) === "3px" && (await css('aside[data-sidebar] a[aria-current="page"]', "backgroundColor")) === rgb("#3A0810"));
  check("the logo sits on a cream plate", (await css("aside[data-sidebar] .kc-logo-plate", "backgroundColor")) === rgb("#F3EBDD"));
  check("the header is a solid cream surface", (await css("header", "backgroundColor")) === rgb("#FFFCF6"), await css("header", "backgroundColor"));
  check("the header shows where you are", (await page.getByTestId("breadcrumb").innerText()).replace(/\s+/g, " ").includes("Home") && (await page.getByTestId("breadcrumb").innerText()).includes("Pipeline"));
  check("the page itself is cream", (await css("body", "backgroundColor")) === rgb("#F7F1E6") || (await css("html", "backgroundColor")) === rgb("#F7F1E6"), await css("body", "backgroundColor"));

  // ---- the command palette: lacquer backdrop, cream panel, actions
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox", { name: "Search pages and actions" }).waitFor({ timeout: 10000 });
  const backdrop = await toRgb(await page.locator('[data-slot="palette-backdrop"]').evaluate((el) => getComputedStyle(el).backgroundColor));
  // Drawn over black, 82% of lacquer (58, 8, 16) lands near (48, 7, 13): dark red, where plain black would be (0, 0, 0).
  const [br, bg, bb] = (backdrop.match(/\d+/g) ?? []).map(Number);
  check("the palette backdrop is lacquer, not black", br >= 40 && br <= 58 && bg < 14 && bb < 20, backdrop);
  const panel = await toRgb(await page.getByRole("combobox", { name: "Search pages and actions" }).evaluate((el) => getComputedStyle(el.closest("[role=dialog]") ?? el.parentElement).backgroundColor));
  check("and its panel is cream", panel === rgb("#FFFCF6"), panel);
  await page.getByRole("combobox", { name: "Search pages and actions" }).fill("visit");
  check("it offers New visit, and Find a client", (await page.getByRole("option", { name: /New visit/ }).count()) === 1);
  await page.getByRole("combobox", { name: "Search pages and actions" }).fill("client");
  check("it can find a client", (await page.getByRole("option", { name: /Find a client/ }).count()) === 1);
  await page.keyboard.press("Escape");

  // ---- Lacquer saves and survives a reload
  await page.goto(`${base}/settings`, { waitUntil: "networkidle" });
  check("Settings lists Crimson & Cream first, marked Default, with its theme names", (await page.getByRole("radiogroup", { name: "Choose a visual direction" }).getByRole("radio", { name: "Crimson & Cream" }).count()) === 1 && /Default/.test(await page.getByRole("radiogroup", { name: "Choose a visual direction" }).getByRole("radio", { name: "Crimson & Cream" }).innerText()) && /Lacquer/.test(await page.getByRole("radiogroup", { name: "Choose a visual direction" }).getByRole("radio", { name: "Crimson & Cream" }).innerText()));
  const firstRadio = await page.getByRole("radiogroup", { name: "Choose a visual direction" }).getByRole("radio").first().getAttribute("aria-label");
  check("and it is the first choice", firstRadio === "Crimson & Cream", firstRadio);
  await page.getByRole("radiogroup", { name: "Choose a theme" }).getByRole("radio", { name: /^Dark/ }).click();
  await page.waitForFunction(() => document.documentElement.classList.contains("dark"));
  await sleep(1200);
  check("Dark is Lacquer: the sidebar goes deeper oxblood", (await css("aside[data-sidebar]", "backgroundColor")) === rgb("#2A0B10"), await css("aside[data-sidebar]", "backgroundColor"));
  const saved = (await db.from("user_preferences").select("direction, theme").eq("user_id", owner.id).single()).data;
  check("the choice is saved to the account", saved?.theme === "dark" && saved?.direction === "crimson", JSON.stringify(saved));
  await page.reload({ waitUntil: "networkidle" });
  check("Lacquer is still there after a reload", (await page.locator("html").evaluate((h) => h.classList.contains("dark"))) && (await page.locator("html").getAttribute("data-direction")) === "crimson");

  // ---- Glass Cyan still works beside it
  await page.getByRole("radiogroup", { name: "Choose a visual direction" }).getByRole("radio", { name: "Glass Cyan" }).click();
  await page.waitForFunction(() => document.documentElement.getAttribute("data-direction") === "glass-cyan-dark");
  await sleep(800);
  check("Glass Cyan's sidebar is not oxblood", (await css("aside[data-sidebar]", "backgroundColor")) !== rgb("#2A0B10") && (await css("aside[data-sidebar]", "backgroundColor")) !== rgb("#5E0F1B"));
  await page.goto(`${base}/leads`, { waitUntil: "networkidle" });
  check("and its active marker is its own accent, not gold", (await css('[data-testid="nav-marker"]', "backgroundColor")) !== rgb("#FFD694"));
  await page.goto(`${base}/settings`, { waitUntil: "networkidle" });
  await page.getByRole("radiogroup", { name: "Choose a visual direction" }).getByRole("radio", { name: "Crimson & Cream" }).click();
  await page.getByRole("radiogroup", { name: "Choose a theme" }).getByRole("radio", { name: /^Light/ }).click();
  await page.waitForFunction(() => document.documentElement.getAttribute("data-direction") === "crimson" && !document.documentElement.classList.contains("dark"));

  // ---- the tokens page
  await page.goto(`${base}/design/tokens`, { waitUntil: "networkidle" });
  check("the tokens page shows both themes with every pair passing", (await page.getByTestId("tokens-light").count()) === 1 && (await page.getByTestId("tokens-dark").count()) === 1 && /All \d+ pairs pass/.test(await page.getByTestId("tokens-light-failing").innerText()) && /All \d+ pairs pass/.test(await page.getByTestId("tokens-dark-failing").innerText()));
  check("it names the two themes", /Crimson & Cream/.test(await page.getByTestId("tokens-light").innerText()) && /Lacquer/.test(await page.getByTestId("tokens-dark").innerText()));
  await ctx.close();

  // ---- staff cannot see the tokens page
  const sctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const sp = await sctx.newPage();
  await sp.goto(`${base}/login`, { waitUntil: "networkidle" });
  await sp.fill("#email", staff.email);
  await sp.fill("#password", password);
  await sp.click('button[type="submit"]');
  await sp.waitForURL(/command-center/, { timeout: 25000 });
  const res = await sp.goto(`${base}/design/tokens`, { waitUntil: "networkidle" });
  check("staff can't open the tokens page", res?.status() === 404);
  await sctx.close();

  // ---- design step 3: the KPI band
  const bctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const bp = await bctx.newPage();
  await bp.goto(`${base}/login`, { waitUntil: "networkidle" });
  await bp.fill("#email", owner.email);
  await bp.fill("#password", password);
  await bp.keyboard.press("Enter");
  await bp.waitForURL(/command-center/, { timeout: 25000 });
  await bp.waitForSelector('[data-slot="kpi-band"]');
  const band = await bp.locator('[data-slot="kpi-band"]').evaluate((el) => { const c = getComputedStyle(el); return { img: c.backgroundImage, r: c.borderRadius }; });
  check("the KPI band is a 54-degree oxblood-to-lacquer cut", /54deg/.test(band.img) && band.r === "14px", JSON.stringify(band));
  check("exactly one gold hero figure in the band", (await bp.locator('[data-slot="kpi-band"] [data-hero]').count()) === 1);
  const heroColor = await bp.locator('[data-slot="kpi-band"] [data-hero]').evaluate((el) => getComputedStyle(el).color);
  check("the hero figure is gold", heroColor === rgb("#FFD694"), heroColor);

  // ---- design step 4: tables
  await bp.waitForSelector('[data-slot="table-container"]');
  const clip = await bp.locator('[data-slot="table-container"]').first().evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }));
  check("today's schedule is not cut off at 1440px", clip.sw <= clip.cw + 1, JSON.stringify(clip));
  const row = bp.locator('[data-slot="table-container"] tbody tr').first();
  await row.focus();
  await bp.keyboard.press("ArrowDown");
  const second = await bp.evaluate(() => { const r = document.activeElement; return r?.tagName === "TR" ? [...r.parentElement.children].indexOf(r) : -1; });
  check("the arrow keys move between table rows", second === 1 || (await bp.locator('[data-slot="table-container"] tbody tr').count()) < 2, second);
  await bp.goto(`${base}/invoices`, { waitUntil: "networkidle" });
  await bp.getByRole("button", { name: "Save this view" }).click();
  await bp.getByLabel("Name this view").fill("Overdue only");
  await bp.getByRole("radio", { name: /^Overdue/ }).click();
  await bp.getByLabel("Name this view").fill("Overdue only");
  await bp.getByRole("button", { name: "Save", exact: true }).click();
  await bp.getByRole("radio", { name: /^All/ }).click();
  await bp.getByRole("button", { name: "Overdue only", exact: true }).click();
  check("a saved view brings the filter back", (await bp.getByRole("radio", { name: /^Overdue/ }).getAttribute("aria-checked")) === "true");
  await bp.reload({ waitUntil: "networkidle" });
  check("the saved view survives a reload", (await bp.getByRole("button", { name: "Overdue only", exact: true }).count()) === 1);
  await bp.getByRole("button", { name: "Remove saved view Overdue only" }).click();
  check("a saved view can be removed", (await bp.getByRole("button", { name: "Overdue only", exact: true }).count()) === 0);
  // ---- design step 6: charts can be read as tables
  await bp.goto(`${base}/command-center`, { waitUntil: "networkidle" });
  const toggle = bp.getByRole("button", { name: "View as table" }).first();
  await toggle.waitFor();
  await toggle.click();
  const tbl = bp.getByRole("table", { name: /as a table/ }).first();
  check("a chart can be shown as a table with exact values", (await tbl.locator("tbody tr").count()) >= 3 && /\$\d|\d/.test(await tbl.locator("tbody tr").first().innerText()));
  await bp.getByRole("button", { name: "View as chart" }).first().click();
  check("and back to the chart", (await bp.getByRole("table", { name: /as a table/ }).count()) === 0);
  await bctx.close();

  // ---- a phone
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const mp = await mctx.newPage();
  await mp.goto(`${base}/login`, { waitUntil: "networkidle" });
  await mp.fill("#email", owner.email);
  await mp.fill("#password", password);
  await mp.click('button[type="submit"]');
  await mp.waitForURL(/command-center/, { timeout: 25000 });
  check("a phone gets no sidebar and no horizontal overflow", (await mp.locator("aside[data-sidebar]").isVisible()) === false && !(await mp.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)));
  await mctx.close();
} finally {
  await browser?.close();
  server.kill();
  await cleanup();
}

const failed = results.filter((r) => !r.ok);
console.log(JSON.stringify(failed, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} checks passed${errors.length ? `; page errors: ${errors.join(" | ")}` : ""}`);
process.exit(failed.length || errors.length ? 1 : 0);
