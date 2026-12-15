import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { handleBooking, MAX_BODY_BYTES } from "@/lib/booking-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Public booking. No sign-in: protection is the size cap, a zod contract, bot traps, Turnstile, rate limits, and
// the quote being recomputed here from the owner's saved prices (see src/lib/booking-server.ts). The service role
// is used only to call the service-role-only functions the page needs.
export async function POST(req: NextRequest) {
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) {
    return NextResponse.json({ ok: false, error: "invalid", message: "Something was wrong with that request." }, { status: 413 });
  }
  const raw = await req.text();
  const out = await handleBooking({ db: createAdminClient(), env: process.env, fetch, now: () => new Date() }, raw, req.headers);
  return NextResponse.json(out.body, { status: out.status, headers: { "cache-control": "no-store", ...out.headers } });
}
