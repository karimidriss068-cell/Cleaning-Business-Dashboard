"use client";

import { useState } from "react";
import { saveServiceArea } from "@/app/actions/business";
import { parseCityList, parseZipList, type ServiceArea } from "@/lib/service-area";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useFinanceAction } from "@/components/invoices/use-finance-action";

/** Where the business works. Empty means not set yet; nothing is turned away until it is filled in. */
export function ServiceAreaForm({ area, canEdit }: { area: ServiceArea; canEdit: boolean }) {
  const { run, pending } = useFinanceAction();
  const [zips, setZips] = useState(area.zips.join(", "));
  const [cities, setCities] = useState(area.cities.join("\n"));
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const z = parseZipList(zips);
    if (z.invalid.length > 0) return setError(`These aren't 5-digit zip codes: ${z.invalid.slice(0, 5).join(", ")}${z.invalid.length > 5 ? "…" : ""}`);
    setError(null);
    run(() => saveServiceArea({ zips: z.zips, cities: parseCityList(cities) }), "Service area saved");
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate aria-label="Service area">
      <p className="text-[13px] text-ink-muted">Where you clean. Leave both empty until you decide; booking won&apos;t turn anyone away while the area is empty.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="sa-zips">Zip codes</Label>
          <Textarea id="sa-zips" rows={4} value={zips} onChange={(e) => setZips(e.target.value)} disabled={!canEdit} aria-invalid={Boolean(error)} placeholder="Separate with commas, spaces or new lines" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sa-cities">Cities</Label>
          <Textarea id="sa-cities" rows={4} value={cities} onChange={(e) => setCities(e.target.value)} disabled={!canEdit} placeholder="One per line" />
        </div>
      </div>
      {error ? <p role="alert" className="text-[12px] text-danger" data-testid="service-area-error">{error}</p> : null}
      {canEdit ? <Button type="submit" disabled={pending} className="h-11 sm:h-9" data-testid="save-service-area">{pending ? "Saving…" : "Save service area"}</Button> : <p className="text-[13px] text-ink-muted">Only the owner or an admin can change this.</p>}
    </form>
  );
}
