import type { Metadata } from "next";
import { LeadForm } from "@/components/intake/lead-form";
import { shownServiceTypes } from "@/config/business";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadIntakeContext } from "@/lib/intake-server";
import { GlassPanel } from "@/components/system/glass-panel";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Request a cleaning", robots: { index: false, follow: false } };

/** The embeddable lead form. The Turnstile site key is public by design; the secret never leaves the server. */
export default async function LeadFormPage() {
  // Read by name at run time (not inlined at build), so the key can be set per deployment.
  const siteKey = process.env["NEXT_PUBLIC_TURNSTILE_SITE_KEY"] || null;
  const live = process.env.NODE_ENV !== "production" || (siteKey && process.env.TURNSTILE_SECRET_KEY && process.env.INTAKE_IP_SALT);
  if (!live) {
    return (
      <GlassPanel level="card" className="space-y-2 p-6 text-center">
        <h1 className="font-heading text-xl font-semibold text-ink">Request a cleaning</h1>
        <p className="text-sm text-ink-muted">This form isn&apos;t available right now. Please call us and we&apos;ll help you directly.</p>
      </GlassPanel>
    );
  }
  // Which request types to offer follows the owner's commercial switch (read with the service role; the visitor can't read it).
  const context = await loadIntakeContext(createAdminClient());
  return <LeadForm siteKey={siteKey} serviceTypes={shownServiceTypes(context.commercialEnabled)} />;
}
