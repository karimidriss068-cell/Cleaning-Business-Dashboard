"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { saveHomePricing } from "@/app/actions/home-pricing";
import { bpsToPercentInput, centsToDollarInput, dollarInputToCents, percentInputToBps } from "@/lib/pricing";
import { homePricingRulesSchema, type Addon, type HomePricingSnapshot } from "@/lib/schemas/home-pricing";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GlassPanel } from "@/components/system/glass-panel";
import { fieldErrors, useFinanceAction } from "@/components/invoices/use-finance-action";

type Field = { id: keyof HomePricingSnapshot; label: string; hint?: string; kind: "dollars" | "percent" | "number" };

const SIZE: Field[] = [
  { id: "baseCents", label: "Starting price ($)", hint: "Every home starts here.", kind: "dollars" },
  { id: "perBedroomCents", label: "Each bedroom ($)", kind: "dollars" },
  { id: "perBathroomCents", label: "Each bathroom ($)", hint: "A half bath counts as half.", kind: "dollars" },
  { id: "per100SqftCents", label: "Each 100 sq ft ($)", kind: "dollars" },
  { id: "minimumVisitCents", label: "Smallest visit price ($)", hint: "No visit is quoted under this.", kind: "dollars" },
];
const TYPES: Field[] = [
  { id: "standardBps", label: "Standard clean (% of the size price)", hint: "100 means the size price as is.", kind: "percent" },
  { id: "deepBps", label: "Deep clean (%)", hint: "150 means 1.5 times. A placeholder until you confirm it.", kind: "percent" },
  { id: "moveOutBps", label: "Move-in or move-out clean (%)", hint: "175 means 1.75 times. A placeholder.", kind: "percent" },
  { id: "postRenovationBps", label: "Post-renovation clean (%)", hint: "200 means 2 times. A placeholder.", kind: "percent" },
];
const DISCOUNTS: Field[] = [
  { id: "discountWeeklyBps", label: "Every week: discount (%)", kind: "percent" },
  { id: "discountBiweeklyBps", label: "Every 2 weeks: discount (%)", kind: "percent" },
  { id: "discountMonthlyBps", label: "Every 4 weeks: discount (%)", kind: "percent" },
];
const TIME: Field[] = [
  { id: "baseMinutes", label: "Starting time (minutes)", kind: "number" },
  { id: "perBedroomMinutes", label: "Each bedroom (minutes)", kind: "number" },
  { id: "perBathroomMinutes", label: "Each bathroom (minutes)", kind: "number" },
  { id: "per100SqftMinutes", label: "Each 100 sq ft (minutes)", kind: "number" },
];
const FEE: Field[] = [
  { id: "lateCancelFeeCents", label: "Late-cancellation fee ($)", hint: "Shown to the customer when they book. A placeholder; nothing is charged by this screen.", kind: "dollars" },
  { id: "lateCancelHours", label: "Counts as late inside (hours)", kind: "number" },
];
const ALL = [...SIZE, ...TYPES, ...DISCOUNTS, ...TIME, ...FEE];

const show = (r: HomePricingSnapshot, f: Field): string => {
  const v = r[f.id] as number;
  return f.kind === "dollars" ? centsToDollarInput(v) : f.kind === "percent" ? bpsToPercentInput(v) : String(v);
};
type AddonRow = { key: string; label: string; price: string; minutes: string; active: boolean };

/** The prices behind the instant quote. Owner and admin only; saving bumps the version each booking records. */
export function HomePricingForm({ rules }: { rules: HomePricingSnapshot }) {
  const { run, pending } = useFinanceAction();
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(ALL.map((f) => [f.id, show(rules, f)])));
  const [addons, setAddons] = useState<AddonRow[]>(() => rules.addons.map((a) => ({ key: a.key, label: a.label, price: centsToDollarInput(a.priceCents), minutes: String(a.minutes), active: a.active })));
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    const nums = Object.fromEntries(ALL.map((f) => {
      const text = values[f.id as string] ?? "";
      const n = f.kind === "dollars" ? dollarInputToCents(text) : f.kind === "percent" ? percentInputToBps(text) : /^\d+$/.test(text.trim()) ? Number(text) : null;
      if (n === null) next[f.id as string] = f.kind === "dollars" ? "Enter dollars, like 25" : f.kind === "percent" ? "Enter a percentage, like 150" : "Enter a whole number";
      return [f.id, n ?? undefined];
    }));
    const rows: Addon[] = addons.map((a, i) => {
      const price = dollarInputToCents(a.price);
      const minutes = /^\d+$/.test(a.minutes.trim()) ? Number(a.minutes) : null;
      if (price === null) next[`addon-price-${i}`] = "Enter dollars, like 35";
      if (minutes === null) next[`addon-min-${i}`] = "Enter whole minutes";
      return { key: a.key, label: a.label, priceCents: price ?? -1, minutes: minutes ?? -1, active: a.active, sortOrder: (i + 1) * 10 };
    });
    if (Object.keys(next).length > 0) return setErrors(next);
    const parsed = homePricingRulesSchema.safeParse({ ...nums, addons: rows });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    run(() => saveHomePricing({ expectedVersion: rules.version, rules: parsed.data }), "Home cleaning prices saved");
  }

  const renderField = (f: Field) => (
    <div key={f.id as string} className="space-y-1.5">
      <Label htmlFor={`hp-${f.id as string}`}>{f.label}</Label>
      <Input id={`hp-${f.id as string}`} inputMode="decimal" value={values[f.id as string]} onChange={(e) => setValues({ ...values, [f.id as string]: e.target.value })} aria-invalid={Boolean(errors[f.id as string])} aria-describedby={`hp-${f.id as string}-h`} className="h-11 md:h-9" />
      <p id={`hp-${f.id as string}-h`} role={errors[f.id as string] ? "alert" : undefined} className={errors[f.id as string] ? "text-[12px] text-danger" : "text-[12px] text-ink-muted"}>{errors[f.id as string] ?? f.hint ?? " "}</p>
    </div>
  );
  const section = (id: string, title: string, fields: Field[], note?: string) => (
    <GlassPanel as="section" aria-labelledby={`hp-${id}`} className="kc-enter space-y-4 p-5 md:p-6">
      <div>
        <h2 id={`hp-${id}`} className="font-heading text-lg font-medium text-ink">{title}</h2>
        {note ? <p className="text-[13px] text-ink-muted">{note}</p> : null}
      </div>
      <div className="grid gap-x-5 gap-y-3 md:grid-cols-2">{fields.map(renderField)}</div>
    </GlassPanel>
  );

  return (
    <form onSubmit={submit} className="space-y-6" noValidate aria-label="Home cleaning prices">
      {section("size", "Price by size", SIZE, "A home's price is the starting price plus its bedrooms, bathrooms and square feet.")}
      {section("types", "Clean types", TYPES, "What each type costs compared with a standard clean.")}
      {section("disc", "Regular visits", DISCOUNTS, "Customers who come back on a schedule pay less for every visit. One-time cleans get no discount.")}
      {section("time", "How long a visit takes", TIME, "Used to book the calendar. The clean type multiplies it.")}
      {section("fee", "Late cancellation", FEE)}
      <GlassPanel as="section" aria-labelledby="hp-addons" className="kc-enter space-y-4 p-5 md:p-6" data-testid="home-addons">
        <div>
          <h2 id="hp-addons" className="font-heading text-lg font-medium text-ink">Add-ons</h2>
          <p className="text-[13px] text-ink-muted">Extras a customer can add to their first visit. Turn one off to hide it without losing it.</p>
        </div>
        <ul className="space-y-3">
          {addons.map((a, i) => (
            <li key={a.key} className="grid gap-3 md:grid-cols-[1fr_8rem_8rem_auto_auto] md:items-start">
              <div className="space-y-1.5">
                <Label htmlFor={`hp-ao-label-${i}`} className="text-[12px] text-ink-muted">Name</Label>
                <Input id={`hp-ao-label-${i}`} value={a.label} onChange={(e) => setAddons(addons.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} className="h-11 md:h-9" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`hp-ao-price-${i}`} className="text-[12px] text-ink-muted">Price ($)</Label>
                <Input id={`hp-ao-price-${i}`} inputMode="decimal" value={a.price} onChange={(e) => setAddons(addons.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} aria-invalid={Boolean(errors[`addon-price-${i}`])} className="h-11 md:h-9" />
                {errors[`addon-price-${i}`] && <p role="alert" className="text-[12px] text-danger">{errors[`addon-price-${i}`]}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`hp-ao-min-${i}`} className="text-[12px] text-ink-muted">Minutes</Label>
                <Input id={`hp-ao-min-${i}`} inputMode="numeric" value={a.minutes} onChange={(e) => setAddons(addons.map((x, j) => (j === i ? { ...x, minutes: e.target.value } : x)))} aria-invalid={Boolean(errors[`addon-min-${i}`])} className="h-11 md:h-9" />
                {errors[`addon-min-${i}`] && <p role="alert" className="text-[12px] text-danger">{errors[`addon-min-${i}`]}</p>}
              </div>
              <div className="flex items-center gap-2 pt-6">
                <Checkbox id={`hp-ao-on-${i}`} checked={a.active} onCheckedChange={(v) => setAddons(addons.map((x, j) => (j === i ? { ...x, active: v === true } : x)))} />
                <Label htmlFor={`hp-ao-on-${i}`} className="text-[13px]">Offered</Label>
              </div>
              <div className="pt-5">
                <Button type="button" variant="ghost" size="sm" aria-label={`Remove ${a.label}`} onClick={() => setAddons(addons.filter((_, j) => j !== i))}><Trash2 className="size-4" aria-hidden /></Button>
              </div>
            </li>
          ))}
        </ul>
        {errors.addons && <p role="alert" className="text-[12px] text-danger">{errors.addons}</p>}
        <Button type="button" variant="secondary" size="sm" data-testid="home-add-addon" onClick={() => setAddons([...addons, { key: `addon_${Date.now().toString(36)}`, label: "New add-on", price: "20", minutes: "15", active: true }])}>
          <Plus className="size-4" aria-hidden /> Add an add-on
        </Button>
      </GlassPanel>
      <div className="flex items-center justify-end gap-3">
        <p className="text-[13px] text-ink-muted">Version {rules.version}. Each booking records the version it used.</p>
        <Button type="submit" disabled={pending} className="h-11 md:h-9" data-testid="save-home-pricing">Save home cleaning prices</Button>
      </div>
    </form>
  );
}
