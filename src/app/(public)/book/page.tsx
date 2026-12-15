import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadBookingContext } from "@/lib/booking-server";
import { BookingForm } from "@/components/booking/booking-form";
import { GlassPanel } from "@/components/system/glass-panel";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Book a cleaning", description: "Get an instant price and book your cleaning online." };

/** The public booking page. Open only once the owner has confirmed the prices; the Turnstile site key is public by design. */
export default async function BookPage() {
  const siteKey = process.env["NEXT_PUBLIC_TURNSTILE_SITE_KEY"] || null;
  const live = process.env.NODE_ENV !== "production" || (siteKey && process.env.TURNSTILE_SECRET_KEY && process.env.INTAKE_IP_SALT);
  const context = live ? await loadBookingContext(createAdminClient()) : null;
  if (!context || !context.pricing.confirmed) {
    return (
      <GlassPanel level="card" className="space-y-2 p-6 text-center" data-testid="booking-closed">
        <h1 className="font-heading text-xl font-semibold text-ink">Book a cleaning</h1>
        <p className="text-sm text-ink-muted">Online booking isn&apos;t open yet. Please call us and we&apos;ll book you in.</p>
      </GlassPanel>
    );
  }
  return <BookingForm pricing={context.pricing} taxOn={context.taxOn} siteKey={siteKey} nowIso={new Date().toISOString()} />;
}
