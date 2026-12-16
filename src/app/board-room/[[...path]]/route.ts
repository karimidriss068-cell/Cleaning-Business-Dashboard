import "server-only";
import fs from "node:fs";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { financeContext } from "@/lib/finance-auth";
import { loadRoster, BOARD } from "../../../../vendor/roast-room/app/lib/seats.mjs";
import { startCouncil, getSession, subscribe, listSaved, loadSaved, MODELS, type SseSink } from "../../../../vendor/roast-room/app/lib/council.mjs";
import { usage, actorContext } from "../../../../vendor/roast-room/app/lib/anthropic.mjs";
import * as watch from "../../../../vendor/roast-room/app/lib/watch.mjs";

// The Roast Room, served from the vendored copy of the roast-room repo (vendor/roast-room). This is the old
// server.mjs as a route handler: the same pages and the same API paths, under /board-room, owner and admin only.
// Static files never pass the proxy (it skips images), so every request checks the role here.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const PUBLIC = path.join(process.cwd(), "vendor", "roast-room", "app", "public");
const PREFIX = "/board-room";
const TYPES: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".ico": "image/x-icon", ".json": "application/json", ".ttf": "font/ttf", ".txt": "text/plain; charset=utf-8" };
const NO_STORE = { "cache-control": "private, no-store" };

const bodySchema = z.object({ prompt: z.string().trim().min(10, "Give the council a real decision (at least a sentence)."), mode: z.enum(["full", "quick"]).catch("full") });

let running: string | null = null;
let watching = false;

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

async function guard() {
  const ctx = await financeContext();
  if (!ctx) return { error: json({ error: "Sign in first." }, 401) };
  if (!ctx.isAdmin) return { error: json({ error: "Owner and admin only." }, 403) };
  return { ctx };
}

function portraitFile(key: string, shape: string) {
  return ["webp", "png", "jpg"].map((x) => `${key}-${shape}.${x}`).find((f) => fs.existsSync(path.join(PUBLIC, "portraits", f)));
}

async function handle(req: NextRequest, segments: string[]) {
  const g = await guard();
  if (g.error) return g.error;
  if (!watching) { watch.startWatching(); watching = true; }
  const p = "/" + segments.join("/");

  if (p === "/api/seats") {
    const seats = loadRoster().map((s) => {
      const frames = ["base", "open", "mid", "blink"].map((sh) => [sh, portraitFile(s.key, sh)] as const).filter((e): e is readonly [string, string] => Boolean(e[1]));
      return { ...s, portraits: Object.fromEntries(frames.map(([sh, f]) => [sh, `${PREFIX}/portraits/${f}`])) };
    });
    return json({ seats, board: BOARD, models: MODELS, runner: "api", hasKey: true });
  }
  if (p === "/api/usage") return json(usage);
  if (p === "/api/council" && req.method === "POST") {
    if (running && getSession(running)?.status === "running") return json({ error: "A council is already in session. Wait for its verdict." }, 409);
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.issues[0]?.message ?? "Bad request" }, 400);
    const userId = g.ctx!.user.id;
    const s = actorContext.run({ userId }, () => startCouncil(parsed.data.prompt.slice(0, 4000), parsed.data.mode));
    running = s.id;
    return json({ id: s.id });
  }
  if (p.startsWith("/api/stream/")) {
    const id = decodeURIComponent(p.split("/").pop() ?? "");
    const s = getSession(id) ?? watch.getLive(id);
    if (!s) return json({ error: "no such session" }, 404);
    const enc = new TextEncoder();
    let closeFns: Array<() => void> = [];
    let ping: ReturnType<typeof setInterval> | undefined;
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const sink: SseSink = {
          write: (chunk) => { try { controller.enqueue(enc.encode(chunk)); } catch { /* the viewer left */ } },
          on: (_event, fn) => { closeFns.push(fn); },
        };
        controller.enqueue(enc.encode(": connected\n\n"));
        ping = setInterval(() => sink.write(": ping\n\n"), 15000);
        req.signal.addEventListener("abort", () => { clearInterval(ping); closeFns.forEach((f) => f()); closeFns = []; try { controller.close(); } catch { /* already closed */ } });
        subscribe(s, sink);
      },
      cancel() { clearInterval(ping); closeFns.forEach((f) => f()); },
    });
    return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-store, no-transform", connection: "keep-alive" } });
  }
  if (p === "/api/sessions") {
    const all = [...listSaved(), ...watch.listLive()].sort((a, b) => (a.id < b.id ? 1 : -1));
    const apiRunning = running && getSession(running)?.status === "running" ? running : null;
    return json({ sessions: all, running: apiRunning, live: watch.runningId() });
  }
  if (p.startsWith("/api/sessions/")) {
    const id = decodeURIComponent(p.split("/").pop() ?? "");
    const x = watch.getLive(id);
    const j = loadSaved(id) ?? (x && { id, title: x.title, mode: x.mode, status: x.status, events: x.events });
    return j ? json(j) : json({ error: "not found" }, 404);
  }

  const file = path.normalize(path.join(PUBLIC, p === "/" ? "index.html" : p));
  if (!file.startsWith(PUBLIC + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return new Response("Not found", { status: 404, headers: { "content-type": "text/plain" } });
  const raw = fs.readFileSync(file);
  let bytes: BodyInit = new Uint8Array(raw);
  // The room's page borrows the dashboard's look: its tokens, fonts and theme are copied in by sync-theme.js, and
  // dashboard-theme.css maps the room's variables to them. The first goes in early so nothing flashes.
  if (path.basename(file) === "index.html") {
    bytes = raw.toString("utf8")
      .replace("</head>", `  <script src="${PREFIX}/sync-theme.js"></script>\n  <link rel="stylesheet" href="${PREFIX}/dashboard-theme.css">\n</head>`);
  }
  return new Response(bytes, { headers: { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream", ...NO_STORE } });
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ path?: string[] }> }) {
  return handle(req, (await params).path ?? []);
}
export async function POST(req: NextRequest, { params }: { params: Promise<{ path?: string[] }> }) {
  return handle(req, (await params).path ?? []);
}
