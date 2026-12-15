import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { allFontClasses } from "@/lib/theme/fonts";
import { PageHeader } from "@/components/shell/page-header";
import { loadSettings } from "@/lib/finance-data";
import { loadBusinessProfile } from "@/lib/business-profile";
import { CommercialSwitch } from "@/components/settings/commercial-switch";
import { ServiceAreaForm } from "@/components/settings/service-area-form";
import { FinanceSettingsForm } from "@/components/settings/finance-settings-form";
import { AppearancePicker } from "@/components/settings/appearance-picker";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from("profiles").select("role").eq("user_id", user.id).maybeSingle()
    : { data: null };
  const isOffice = profile !== null && profile.role !== "subcontractor";
  const isOwner = profile?.role === "owner";
  const canEditFinance = profile?.role === "owner" || profile?.role === "admin";
  const finance = isOffice ? await loadSettings(supabase) : null;
  const commercialOn = isOffice ? (await loadBusinessProfile()).commercialEnabled : false;
  const { data: profileRow } = isOffice ? await supabase.from("business_profile").select("service_zips, service_cities").maybeSingle() : { data: null };

  return (
    // The previews show every direction's typefaces, so this page (only)
    // loads all of them; everywhere else loads just the selected direction's.
    <div className={`${allFontClasses} mx-auto w-full max-w-[1200px] space-y-8 px-4 py-6 md:px-6`}>
      <PageHeader eyebrow="Settings" title="Appearance" description="How the app looks for you. Everyone on the team picks their own." />
      <section aria-label="Appearance" className="kc-enter rounded-lg border glass-card p-5 md:p-6" style={{ "--i": 1 } as React.CSSProperties}>
        <AppearancePicker />
      </section>
      {canEditFinance && commercialOn && (
        <Link
          href="/settings/pricing"
          className="kc-enter flex items-center justify-between gap-3 rounded-lg border glass-card p-5 outline-none transition-colors hover:border-brand focus-visible:ring-2 focus-visible:ring-ring"
          style={{ "--i": 2 } as React.CSSProperties}
        >
          <span>
            <span className="block font-heading text-lg font-medium text-ink">Pricing rules</span>
            <span className="block text-[13px] text-ink-muted">Labor, supplies, margin target and floor, and a rate for each kind of space.</span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-ink-muted" aria-hidden />
        </Link>
      )}
      {canEditFinance && (
        <Link
          href="/settings/home-pricing"
          className="kc-enter flex items-center justify-between gap-3 rounded-lg border glass-card p-5 outline-none transition-colors hover:border-brand focus-visible:ring-2 focus-visible:ring-ring"
          style={{ "--i": 2 } as React.CSSProperties}
        >
          <span>
            <span className="block font-heading text-lg font-medium text-ink">Home cleaning prices</span>
            <span className="block text-[13px] text-ink-muted">The instant quote: size, clean types, regular-visit discounts, add-ons and the late-cancellation fee.</span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-ink-muted" aria-hidden />
        </Link>
      )}
      {canEditFinance && (
        <Link
          href="/settings/compliance"
          className="kc-enter flex items-center justify-between gap-3 rounded-lg border glass-card p-5 outline-none transition-colors hover:border-brand focus-visible:ring-2 focus-visible:ring-ring"
          style={{ "--i": 2 } as React.CSSProperties}
        >
          <span>
            <span className="block font-heading text-lg font-medium text-ink">Compliance documents</span>
            <span className="block text-[13px] text-ink-muted">Insurance certificates, W-9, contracts and bid PDFs, with expiry dates.</span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-ink-muted" aria-hidden />
        </Link>
      )}
      {canEditFinance && (
        <Link
          href="/settings/integrations"
          className="kc-enter flex items-center justify-between gap-3 rounded-lg border glass-card p-5 outline-none transition-colors hover:border-brand focus-visible:ring-2 focus-visible:ring-ring md:p-6"
          style={{ "--i": 2 } as React.CSSProperties}
        >
          <span>
            <span className="block font-heading text-lg font-medium text-ink">Integrations</span>
            <span className="block text-[13px] text-ink-muted">GoHighLevel connection, automated texts, sync status and failed syncs.</span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-ink-muted" aria-hidden />
        </Link>
      )}
      {isOwner && (
        <Link
          href="/settings/ai-usage"
          className="kc-enter flex items-center justify-between gap-3 rounded-lg border glass-card p-5 outline-none transition-colors hover:border-brand focus-visible:ring-2 focus-visible:ring-ring md:p-6"
          style={{ "--i": 3 } as React.CSSProperties}
        >
          <span>
            <span className="block font-heading text-lg font-medium text-ink">AI usage</span>
            <span className="block text-[13px] text-ink-muted">What AI has cost, spending caps and the kill switch.</span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-ink-muted" aria-hidden />
        </Link>
      )}
      {profileRow && (
        <>
          <PageHeader eyebrow="Business" title="Service area" description="Where MAKI Clean works." className="pt-2" />
          <section aria-label="Service area" className="kc-enter rounded-lg border glass-card p-5 md:p-6" style={{ "--i": 2 } as React.CSSProperties}>
            <ServiceAreaForm area={{ zips: profileRow.service_zips, cities: profileRow.service_cities }} canEdit={canEditFinance} />
          </section>
        </>
      )}
      {isOffice && (
        <section aria-label="Commercial bidding" className="kc-enter rounded-lg border glass-card p-5 md:p-6" style={{ "--i": 2 } as React.CSSProperties}>
          <CommercialSwitch enabled={commercialOn} canChange={isOwner} />
        </section>
      )}
      {finance && (
        <>
          <PageHeader eyebrow="Business" title="Invoicing & payouts" description="Sales tax, due dates and the 1099 threshold." className="pt-2" />
          <section aria-label="Invoicing and payout settings" className="kc-enter rounded-lg border glass-card p-5 md:p-6" style={{ "--i": 2 } as React.CSSProperties}>
            <FinanceSettingsForm settings={finance} canEdit={canEditFinance} />
          </section>
        </>
      )}
    </div>
  );
}
