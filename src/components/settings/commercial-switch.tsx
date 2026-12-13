"use client";

import { setCommercialEnabled } from "@/app/actions/business";
import { COMMERCIAL_FEATURES } from "@/config/business";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useFinanceAction } from "@/components/invoices/use-finance-action";

/** Owner only: the one switch for commercial bidding. Off means residential first; nothing is deleted. */
export function CommercialSwitch({ enabled, canChange }: { enabled: boolean; canChange: boolean }) {
  const { run, pending } = useFinanceAction();
  return (
    <div className="space-y-3" data-testid="commercial-switch">
      <div className="flex items-start gap-2.5">
        <Checkbox
          id="commercial-on"
          checked={enabled}
          disabled={!canChange || pending}
          onCheckedChange={(v) => run(() => setCommercialEnabled({ enabled: v === true }), v === true ? "Commercial bidding is on" : "Commercial bidding is off")}
          className="mt-0.5"
          data-testid="commercial-on"
        />
        <div>
          <Label htmlFor="commercial-on" className="font-medium">Commercial bidding</Label>
          <p className="text-[12px] text-ink-muted">Off by default. Turning it on brings back what is listed below; turning it off hides it again. Nothing is deleted either way.</p>
        </div>
      </div>
      <ul className="list-disc space-y-0.5 pl-9 text-[13px] text-ink-muted">
        {COMMERCIAL_FEATURES.map((f) => <li key={f}>{f}</li>)}
      </ul>
      {!canChange ? <p className="pl-9 text-[13px] text-ink-muted">Only the owner can change this.</p> : null}
    </div>
  );
}
