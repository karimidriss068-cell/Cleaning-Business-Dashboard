"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Script from "next/script";
import { CheckCircle2, Loader2 } from "lucide-react";
import { ARRIVAL_WINDOWS, BOOKING_TERMS_VERSION, cancellationWording, openDays, openWindows, windowStart, type ArrivalHour } from "@/lib/booking";
import { quoteHomeClean, QuoteError } from "@/lib/home-quote";
import { formatCalendarDate, formatCents } from "@/lib/format";
import { CONSENT_VERSION, CONSENT_WORDING, HONEYPOT_FIELD } from "@/lib/intake";
import { CLEAN_TYPES, FREQUENCIES, cleanTypeLabel, frequencyLabel, type CleanType, type Frequency, type HomePricingSnapshot } from "@/lib/schemas/home-pricing";
import { bookingRequestSchema, type BookingResponse } from "@/lib/schemas/booking";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { GlassPanel } from "@/components/system/glass-panel";

const cleanTypeHelp: Record<CleanType, string> = {
  standard: "Regular upkeep: kitchens, bathrooms, floors, dusting.",
  deep: "Top to bottom: baseboards, grout, inside appliances' surfaces and more.",
  move_out: "An empty home, ready for the next person.",
  post_renovation: "Dust and debris after building or remodeling work.",
};
const bedOptions = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const bathOptions = [2, 3, 4, 5, 6, 8, 10]; // halves: 1, 1.5, 2, 2.5, 3, 4, 5 baths
const bathLabel = (halves: number) => `${halves / 2}`;
const dayLabel = (d: string) => formatCalendarDate(d);

type FieldKey = "name" | "phone" | "email" | "addressLine1" | "zip" | "sqft" | "startAt" | "acceptTerms" | "form" | "cleanType" | "frequency";
type Errors = Partial<Record<FieldKey, string>>;

/** A set of cards where exactly one is chosen (clean type, how often). */
function Choice<T extends string>({ label, value, options, onChange, testId }: { label: string; value: T; options: { value: T; title: string; note?: string }[]; onChange: (v: T) => void; testId: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-2 sm:grid-cols-2" data-testid={testId}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          data-testid={`${testId}-${o.value}`}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-md border p-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
            value === o.value ? "border-brand bg-surface-raised text-ink" : "border-hairline text-ink-muted hover:border-brand",
          )}
        >
          <span className="block text-sm font-medium text-ink">{o.title}</span>
          {o.note ? <span className="mt-0.5 block text-[12px] leading-snug">{o.note}</span> : null}
        </button>
      ))}
    </div>
  );
}

const sectionClass = "space-y-3";

/** The public booking page: a home, a clean, a time, a name, a card. The price on screen is the one the server recomputes. */
export function BookingForm({ pricing, taxOn, siteKey, nowIso }: { pricing: HomePricingSnapshot; taxOn: boolean; siteKey: string | null; nowIso: string }) {
  const uid = useId();
  const now = useMemo(() => new Date(nowIso), [nowIso]);
  const days = useMemo(() => openDays(now, 14), [now]);
  const [beds, setBeds] = useState(2);
  const [bathsHalves, setBathsHalves] = useState(2);
  const [sqft, setSqft] = useState("");
  const [cleanType, setCleanType] = useState<CleanType>("standard");
  const [frequency, setFrequency] = useState<Frequency>("one_time");
  const [addonKeys, setAddonKeys] = useState<string[]>([]);
  const [day, setDay] = useState<string>(days[0] ?? "");
  const [hour, setHour] = useState<ArrivalHour | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [zip, setZip] = useState("");
  const [accessNotes, setAccessNotes] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [consent, setConsent] = useState(false);
  const [trap, setTrap] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<{ number: number; status: "awaiting_card" | "confirmed"; first: string } | null>(null);
  const startedAt = useRef(0);
  const widget = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [scriptReady, setScriptReady] = useState(false);

  useEffect(() => {
    startedAt.current = performance.now();
  }, []);
  useEffect(() => {
    if (!siteKey || !scriptReady || !widget.current || widgetId.current !== undefined || !window.turnstile) return;
    widgetId.current = window.turnstile.render(widget.current, { sitekey: siteKey, callback: setToken, "expired-callback": () => setToken(null), "error-callback": () => setToken(null) });
  }, [siteKey, scriptReady]);
  useEffect(() => {
    if (done) headingRef.current?.focus();
  }, [done]);

  const windows = day ? openWindows(day, now) : [];
  const sqftNum = /^\d{3,5}$/.test(sqft.trim()) ? Number(sqft) : null;
  const quote = useMemo(() => {
    if (sqftNum === null || sqftNum < 200 || sqftNum > 20000) return null;
    try {
      return quoteHomeClean({ beds, bathsHalves, sqft: sqftNum, cleanType, frequency, addonKeys }, pricing);
    } catch (e) {
      if (e instanceof QuoteError) return null;
      throw e;
    }
  }, [beds, bathsHalves, sqftNum, cleanType, frequency, addonKeys, pricing]);
  const activeAddons = pricing.addons.filter((a) => a.active);
  const policy = cancellationWording(pricing.lateCancelFeeCents, pricing.lateCancelHours);
  const discountText = (f: Frequency) => {
    const bps = f === "weekly" ? pricing.discountWeeklyBps : f === "biweekly" ? pricing.discountBiweeklyBps : f === "monthly" ? pricing.discountMonthlyBps : 0;
    return bps > 0 ? `Save ${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 1)}% on every visit` : undefined;
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    const startAt = day && hour !== null ? windowStart(day, hour).toISOString() : undefined;
    const payload = {
      name, phone, email: email || undefined, addressLine1, addressLine2: addressLine2 || undefined, zip,
      beds, bathsHalves, sqft: sqftNum ?? 0, cleanType, frequency, addonKeys, startAt, accessNotes: accessNotes || undefined,
      pricingVersion: pricing.version, acceptTerms, termsVersion: BOOKING_TERMS_VERSION,
      consent, consentVersion: consent ? CONSENT_VERSION : undefined,
      page: typeof window !== "undefined" ? window.location.href : undefined,
      utm: readUtm(),
      [HONEYPOT_FIELD]: trap || undefined,
      elapsedMs: Math.round(performance.now() - startedAt.current),
      turnstileToken: token ?? undefined,
    };
    const local = bookingRequestSchema.safeParse(payload);
    if (!local.success) {
      const next: Errors = {};
      for (const issue of local.error.issues) {
        const key = String(issue.path[0]) as FieldKey;
        next[key === ("bathsHalves" as string) || key === ("beds" as string) ? "sqft" : key] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    if (siteKey && !token) return setErrors({ form: "Please wait for the security check to finish, then book again." });
    setErrors({});
    setPending(true);
    try {
      const res = await fetch("/api/public/bookings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const out = (await res.json()) as BookingResponse;
      if (out.ok) {
        // A saved card is the last step: the card page is the one that holds it.
        if (out.cardUrl) {
          window.location.assign(out.cardUrl);
          return;
        }
        setDone({ number: out.bookingNumber, status: out.status, first: name.trim().split(/\s+/)[0] ?? "" });
        return;
      }
      const next: Errors = {};
      for (const [k, msgs] of Object.entries(out.fields ?? {})) if (msgs?.[0]) next[k as FieldKey] = msgs[0];
      if (Object.keys(next).length === 0) next.form = out.message;
      setErrors(next);
      if (siteKey) {
        window.turnstile?.reset(widgetId.current);
        setToken(null);
      }
    } catch {
      setErrors({ form: "We couldn't send that. Check your connection and try again." });
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <GlassPanel level="card" role="status" className="kc-enter space-y-3 p-6 text-center sm:p-8" data-testid="booking-done">
        <CheckCircle2 className="mx-auto size-10 text-success" aria-hidden />
        <h1 ref={headingRef} tabIndex={-1} className="font-heading text-2xl font-semibold text-ink outline-none">You&apos;re booked{done.first ? `, ${done.first}` : ""}</h1>
        <p className="text-base text-ink">Booking #{done.number}. We&apos;ll text or call to confirm before your visit.</p>
      </GlassPanel>
    );
  }

  const err = (k: FieldKey) => errors[k];
  const field = (id: string, label: string, input: React.ReactNode, key: FieldKey) => (
    <div className="space-y-1.5">
      <Label htmlFor={`${uid}-${id}`}>{label}</Label>
      {input}
      {err(key) && <p id={`${uid}-${id}-e`} role="alert" className="text-[13px] text-danger">{err(key)}</p>}
    </div>
  );

  return (
    <>
      {siteKey && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={() => setScriptReady(true)} />}
      <form onSubmit={submit} noValidate className="space-y-6" aria-label="Book a cleaning">
        <div className="space-y-1">
          <h1 className="font-heading text-3xl font-semibold text-ink">Book a cleaning</h1>
          <p className="text-sm text-ink-muted">See your price as you go. It takes about 3 minutes.</p>
        </div>

        <GlassPanel level="card" className="space-y-5 p-5 sm:p-6">
          <section className={sectionClass} aria-labelledby={`${uid}-home`}>
            <h2 id={`${uid}-home`} className="font-heading text-lg font-medium text-ink">Your home</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor={`${uid}-beds`}>Bedrooms</Label>
                <select id={`${uid}-beds`} data-testid="beds" value={beds} onChange={(e) => setBeds(Number(e.target.value))} className="h-12 w-full rounded-md border border-border-input bg-input px-3 text-sm text-ink">
                  {bedOptions.map((b) => <option key={b} value={b}>{b === 0 ? "Studio" : b}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${uid}-baths`}>Bathrooms</Label>
                <select id={`${uid}-baths`} data-testid="baths" value={bathsHalves} onChange={(e) => setBathsHalves(Number(e.target.value))} className="h-12 w-full rounded-md border border-border-input bg-input px-3 text-sm text-ink">
                  {bathOptions.map((b) => <option key={b} value={b}>{bathLabel(b)}</option>)}
                </select>
              </div>
              {field("sqft", "Square feet", <Input id={`${uid}-sqft`} data-testid="sqft" inputMode="numeric" maxLength={5} value={sqft} onChange={(e) => setSqft(e.target.value.replace(/\D/g, ""))} aria-invalid={!!err("sqft")} aria-describedby={err("sqft") ? `${uid}-sqft-e` : undefined} className="h-12" placeholder="For example 900" />, "sqft")}
            </div>
          </section>

          <section className={sectionClass} aria-labelledby={`${uid}-type`}>
            <h2 id={`${uid}-type`} className="font-heading text-lg font-medium text-ink">What kind of clean?</h2>
            <Choice label="Kind of clean" testId="clean-type" value={cleanType} onChange={setCleanType} options={CLEAN_TYPES.map((t) => ({ value: t, title: cleanTypeLabel[t], note: cleanTypeHelp[t] }))} />
          </section>

          <section className={sectionClass} aria-labelledby={`${uid}-freq`}>
            <h2 id={`${uid}-freq`} className="font-heading text-lg font-medium text-ink">How often?</h2>
            <Choice label="How often" testId="frequency" value={frequency} onChange={setFrequency} options={FREQUENCIES.map((f) => ({ value: f, title: frequencyLabel[f], note: discountText(f) }))} />
          </section>

          {activeAddons.length > 0 && (
            <section className={sectionClass} aria-labelledby={`${uid}-addons`}>
              <h2 id={`${uid}-addons`} className="font-heading text-lg font-medium text-ink">Add-ons <span className="text-sm font-normal text-ink-muted">(first visit)</span></h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {activeAddons.map((a) => (
                  <li key={a.key} className="flex items-center gap-3 rounded-md border border-hairline p-3">
                    <Checkbox id={`${uid}-ao-${a.key}`} data-testid={`addon-${a.key}`} checked={addonKeys.includes(a.key)} onCheckedChange={(v) => setAddonKeys(v === true ? [...addonKeys, a.key] : addonKeys.filter((k) => k !== a.key))} className="size-6" />
                    <Label htmlFor={`${uid}-ao-${a.key}`} className="flex flex-1 justify-between gap-2 text-sm"><span>{a.label}</span><span className="text-ink-muted tabular">+{formatCents(a.priceCents, { hideZeroCents: true })}</span></Label>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className={sectionClass} aria-labelledby={`${uid}-when`}>
            <h2 id={`${uid}-when`} className="font-heading text-lg font-medium text-ink">When?</h2>
            {days.length === 0 ? (
              <p className="text-sm text-ink-muted">No times are open right now. Please call us.</p>
            ) : (
              <>
                <div role="radiogroup" aria-label="Day" className="flex gap-2 overflow-x-auto pb-1" data-testid="days">
                  {days.map((d) => (
                    <button key={d} type="button" role="radio" aria-checked={day === d} data-testid={`day-${d}`} onClick={() => { setDay(d); setHour(null); }}
                      className={cn("shrink-0 rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring", day === d ? "border-brand bg-surface-raised text-ink" : "border-hairline text-ink-muted hover:border-brand")}>
                      {dayLabel(d)}
                    </button>
                  ))}
                </div>
                <div role="radiogroup" aria-label="Arrival window" className="grid gap-2 sm:grid-cols-3" data-testid="windows">
                  {ARRIVAL_WINDOWS.map((w) => {
                    const open = windows.some((x) => x.hour === w.hour);
                    return (
                      <button key={w.hour} type="button" role="radio" aria-checked={hour === w.hour} disabled={!open} data-testid={`window-${w.hour}`} onClick={() => setHour(w.hour)}
                        className={cn("rounded-md border px-3 py-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40", hour === w.hour ? "border-brand bg-surface-raised text-ink" : "border-hairline text-ink-muted hover:border-brand")}>
                        {w.label}
                      </button>
                    );
                  })}
                </div>
                {err("startAt") && <p role="alert" className="text-[13px] text-danger">{err("startAt")}</p>}
              </>
            )}
          </section>

          <section className={sectionClass} aria-labelledby={`${uid}-you`}>
            <h2 id={`${uid}-you`} className="font-heading text-lg font-medium text-ink">About you</h2>
            {field("name", "Your name", <Input id={`${uid}-name`} name="name" data-testid="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-invalid={!!err("name")} className="h-12" />, "name")}
            <div className="grid gap-4 sm:grid-cols-2">
              {field("phone", "Mobile phone", <Input id={`${uid}-phone`} name="phone" data-testid="phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" aria-invalid={!!err("phone")} className="h-12" />, "phone")}
              {field("email", "Email (optional)", <Input id={`${uid}-email`} name="email" data-testid="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" aria-invalid={!!err("email")} className="h-12" />, "email")}
            </div>
            {field("address", "Street address", <Input id={`${uid}-address`} name="address" data-testid="address" value={addressLine1} onChange={(e) => setAddressLine1(e.target.value)} autoComplete="address-line1" aria-invalid={!!err("addressLine1")} className="h-12" />, "addressLine1")}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor={`${uid}-address2`}>Apartment or unit (optional)</Label>
                <Input id={`${uid}-address2`} value={addressLine2} onChange={(e) => setAddressLine2(e.target.value)} autoComplete="address-line2" className="h-12" />
              </div>
              {field("zip", "Zip code", <Input id={`${uid}-zip`} name="zip" data-testid="zip" inputMode="numeric" maxLength={5} value={zip} onChange={(e) => setZip(e.target.value.replace(/\D/g, ""))} autoComplete="postal-code" aria-invalid={!!err("zip")} className="h-12" />, "zip")}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${uid}-notes`}>How do we get in? (optional)</Label>
              <Textarea id={`${uid}-notes`} rows={2} maxLength={500} value={accessNotes} onChange={(e) => setAccessNotes(e.target.value)} placeholder="Door code, doorman, where the key is. Shared only with the cleaner on the day." />
            </div>
          </section>
        </GlassPanel>

        <GlassPanel level="card" className="space-y-4 p-5 sm:p-6" data-testid="quote-panel" aria-live="polite">
          <h2 className="font-heading text-lg font-medium text-ink">Your price</h2>
          {quote ? (
            <>
              <ul className="space-y-1 text-sm" data-testid="quote-lines">
                {quote.lines.map((l, i) => (
                  <li key={i} className="flex justify-between gap-3"><span className="text-ink-muted">{l.label}</span><span className="text-ink tabular">{l.cents < 0 ? "−" : ""}{formatCents(Math.abs(l.cents), { hideZeroCents: true })}</span></li>
                ))}
              </ul>
              <p className="flex items-baseline justify-between border-t border-hairline pt-3 font-heading text-xl font-medium text-ink">
                <span>First visit</span><span className="tabular" data-testid="quote-first">{formatCents(quote.firstVisitCents, { hideZeroCents: true })}</span>
              </p>
              {quote.recurringVisitCents !== null && <p className="text-sm text-ink-muted" data-testid="quote-recurring">Then {formatCents(quote.recurringVisitCents, { hideZeroCents: true })} each visit, {frequencyLabel[frequency].toLowerCase()}.</p>}
              <p className="text-[13px] text-ink-muted">About {quote.minutes / 60} hours.{taxOn ? " Sales tax is added where it applies." : ""}</p>
            </>
          ) : (
            <p className="text-sm text-ink-muted" data-testid="quote-empty">Tell us your home&apos;s size to see your price.</p>
          )}
        </GlassPanel>

        <GlassPanel level="card" className="space-y-4 p-5 sm:p-6">
          <h2 className="font-heading text-lg font-medium text-ink">Card on file</h2>
          <p className="text-sm text-ink-muted">After you book, you&apos;ll save a card on a secure page. Nothing is charged now; the card is charged for your cleaning after it&apos;s done.</p>
          <div className="space-y-1.5">
            <div className="flex items-start gap-3">
              <Checkbox id={`${uid}-terms`} data-testid="terms" checked={acceptTerms} onCheckedChange={(c) => setAcceptTerms(c === true)} aria-invalid={!!err("acceptTerms")} className="mt-0.5 size-6" />
              <label htmlFor={`${uid}-terms`} className="text-[13px] leading-snug text-ink" data-testid="policy">{policy}</label>
            </div>
            {err("acceptTerms") && <p role="alert" className="text-[13px] text-danger">{err("acceptTerms")}</p>}
          </div>
          <div className="flex items-start gap-3">
            <Checkbox id={`${uid}-consent`} data-testid="consent" checked={consent} onCheckedChange={(c) => setConsent(c === true)} className="mt-0.5 size-6" />
            <label htmlFor={`${uid}-consent`} className="text-[13px] leading-snug text-ink-muted">{CONSENT_WORDING} <span className="text-ink">(Optional.)</span></label>
          </div>
          <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label htmlFor={`${uid}-trap`}>Leave this field empty</label>
            <input id={`${uid}-trap`} name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
          </div>
          {siteKey && <div ref={widget} data-testid="turnstile" className="min-h-[65px]" />}
          {errors.form && <p role="alert" className="text-sm text-danger" data-testid="form-error">{errors.form}</p>}
          <Button type="submit" disabled={pending} className="h-14 w-full text-base" data-testid="book">
            {pending ? <><Loader2 className="animate-spin" aria-hidden /> Booking…</> : "Book and add a card"}
          </Button>
        </GlassPanel>
      </form>
    </>
  );
}

function readUtm(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const q = new URLSearchParams(window.location.search);
  const utm: Record<string, string> = {};
  for (const k of ["source", "medium", "campaign", "term", "content"]) {
    const v = q.get(`utm_${k}`);
    if (v) utm[k] = v.slice(0, 200);
  }
  return utm;
}
