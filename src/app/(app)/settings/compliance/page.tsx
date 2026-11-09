import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { nyToday } from "@/lib/format";
import { loadCompliance } from "@/lib/compliance-data";
import { PageHeader } from "@/components/shell/page-header";
import { ComplianceScreen } from "@/components/compliance/compliance-screen";

export const metadata: Metadata = { title: "Compliance documents" };
export const dynamic = "force-dynamic";

/** Owner and admin: insurance certificates, W-9, contracts and bid PDFs, with expiry dates. */
export default async function CompliancePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("user_id", user.id).eq("is_active", true).maybeSingle();
  if (profile?.role !== "owner" && profile?.role !== "admin") redirect("/settings");

  const { docs, accounts, projects } = await loadCompliance(supabase);
  return (
    <div className="mx-auto w-full max-w-[1000px] space-y-6 px-4 py-6 md:px-6">
      <Link href="/settings" className="inline-flex items-center gap-1.5 text-[13px] text-ink-muted outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ring">
        <ArrowLeft className="size-3.5" aria-hidden /> Settings
      </Link>
      <PageHeader eyebrow="Settings" title="Compliance documents" description="Our certificate of insurance, client certificates, our W-9, contracts and bid PDFs, with the dates that matter." />
      <ComplianceScreen docs={docs} accounts={accounts} projects={projects} today={nyToday()} />
    </div>
  );
}
