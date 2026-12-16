# Bots section: plan

Status: plan only. No code, migration or DB command has been run for it. Nothing here starts until the owner answers the open questions (last section) and says go. The roadmap lists "agent teams" in its order, and the owner has now asked for it, so this is approved work, but only in the steps below.

## 1. What we are building

A "Bots" section (owner and admin only) with four bots. Every bot only **drafts**. The owner approves every draft, and nothing sends a text, moves money or changes a price on its own.

| Bot | Model | Does | Trigger |
|---|---|---|---|
| Lead responder | Grok (`grok-4-fast` default, `grok-4` for edits) | First reply to a new lead within 5 min; quote follow-ups at day 0, 1, 3, 7, 30 from the playbook scripts | Phase 1 on demand; Phase 2 the new-lead event |
| Reviews & membership | Grok | Review ask after a clean, recurring-membership offer, review-reply drafts | On demand (completed-visit list) |
| Owner brief | Claude `claude-sonnet-5-5` | Daily summary: leads, bookings, problems, AI spend | On demand; Phase 2 once a day |
| Margin check | Claude `claude-haiku-5-5` | Flags a quote or visit under the margin floor | On demand; after quote save in Phase 2 |

Split of duties (fixed): Grok writes customer-facing words; Claude handles internal numbers and core systems. Ad-spend watcher is later, once ads run (out of scope).

The margin number itself is **deterministic code** (`src/lib/margin.ts`), never model output. Claude only writes the one-line explanation on the flag, and the flag exists with or without the model call.

## 2. What exists and what we reuse

- `src/lib/ai/call-model.ts` is the only way to call a model. It takes `feature`, `actor {type:"bot", id}`, `model`, `maxTokens` (max 8192), `cacheSystem`, and does reserve, send, settle. It refuses with `AiRefusedError` (`kill_switch`, `budget`, `not_configured`, `bad_request`) or `AiProviderError`. Models are in `src/lib/ai/pricing.ts` (`grok-4`, `grok-4-fast`, plus Claude models); prices are placeholders to confirm. `THINKING_OFF` is Anthropic only; xAI needs nothing.
- Caps: default `*` bot row is $0.50/day and $5/month, `*` feature row exists, global $2/day and $20/month. We keep these. Four bots at $0.50 each can hit $2/day, which is the **global** daily cap, so the global cap is what limits them together (see open question).
- `GET /api/growth/snapshot` and `growth_inputs_for_bots()` (service role, read-only, `GROWTH_API_KEY` Bearer). The Owner brief reads this and nothing wider for numbers.
- GHL: `ghl_claim_message` (claims before sending, refuses without `contacts.sms_consent` or on `opt_outs`), `message_log` (dry-run writes here), `src/lib/ghl/send-rules.ts` (`isQuietHours` 8am-9pm NY, `nextSendTime`, `decideSend` limits, `isStopKeyword`, `renderTemplate`), `runOutbound`/`drainQueue` in `src/lib/ghl/sync.ts`, `src/lib/ghl/client.ts` as the only token reader. Dry-run is default; live needs a second confirm and the text must contain "STOP".
- Lead creation: `intake_lead` (public form, bookings) and `ghl_upsert_lead` (webhook and daily reconcile) both end in `private.create_lead_core`. Staff `create_lead` uses the same core.
- Prototype: `src/app/(app)/(office)/agents/page.tsx` and `src/components/agents/*` (sample data, eight made-up agents, `prototype: true` in `src/config/navigation.ts`, gated by `NEXT_PUBLIC_PROTOTYPE_ROUTES`). We do **not** switch the prototype on. We reuse its look (roster cards, feed) by building the real screens fresh; `agent-data.ts` sample content never ships on a real page (CLAUDE.md "No fake data on real pages"). Delete or leave the prototype alone at the end (open question).
- Playbook scripts: **none exist in the repo.** `grep -ri playbook` finds only design mock-ups (`design/agents-vault/*`, `docs/design/agents/index.html`, where "playbook card" means an SOP idea). Proposal: a table `bot_playbook_scripts` (key, bot, step, body, version, active), edited by the owner on `/bots/playbook`, with merge fields (`{first_name}`, `{business}`, `{quote_total}`, `{pay_link}`). The owner must supply the real scripts (day 0/1/3/7/30, first reply, review ask, membership offer, review replies). Until they do, the responder refuses to draft ("No script for this step") rather than inventing sales copy.

## 3. Screens and navigation

New nav group item **Bots** (`/bots`, icon `Bot`, section "Business", `adminOnly: true`) added to `src/config/navigation.ts` next to Roast Room. The existing prototype Agent room entry stays hidden. The `/bots/*` pages are in `src/app/(app)/(office)/bots/`, call `getUser()`, redirect staff, use `GlassPanel`/`Card`, `StatusPill` (status never color alone), `AnimatedNumber` for spend, `Skeleton` loading.tsx beside each page, tokens only, checked in all directions and both themes at 1440 and 390 px.

1. `/bots` Roster: one card per bot (name, model, what it may read, on/off, mode on-demand or event/daily, last run, drafts waiting, spend today of its cap). "Run now" button per bot with the cost estimate beside it. Master switch for the section.
2. `/bots/queue` Proposals queue: list filtered by bot and status. Open a draft: shows the lead or visit it concerns (name only as needed), the draft text, the reason ("Day 3 follow-up, no reply since quote"), the checks that will apply (consent yes/no, STOP, quiet hours, mode dry-run/live). Actions: **Approve** (as is), **Edit then approve** (edited text replaces the draft, the original is kept), **Reject** (reason list), **Snooze**. Sending is the existing GHL path, shown as "Queued for dry-run" or "Will send after 8am".
3. `/bots/activity` Activity log: every run and every draft state change (who, when, bot, outcome, cost cents). Counts and ids only, no message bodies in the log list (bodies stay on the draft row).
4. `/bots/spend` Spend and guardrails: spend per bot and per feature today/month against caps (reads `usage-data.ts`), the kill switch status (read-only link to `/settings/ai-usage`, which stays the owner-only place to change caps), margin floor setting, send mode per bot, quiet hours display, "drafts expire after" setting, playbook link.
5. `/bots/playbook` Script editor (owner/admin), version bumped on save.

Phone layout: roster as a stack, queue as a list with a bottom sheet for the open draft; approve targets 48px+.

## 4. Data model sketch

All tables: RLS on, `select` for owner/admin only, **no write grants or write policies** for signed-in users; cleaners and staff get nothing. Money in integer cents, timestamps `timestamptz`, day boundaries in America/New_York. A new migration per step, applied only to project `lijsaulkeaqlriwqgxty`, each with a rolled-back SQL test under `supabase/tests/33_...` onward. `database.types.ts` regenerated, never hand-edited.

- `bot_settings` (one row per bot key `lead_responder|reviews_membership|owner_brief|margin_check`): `enabled`, `mode` (`on_demand|event|daily`), `send_mode` (`dry_run|live`, default `dry_run`), `draft_expiry_hours`, `version`.
- `bot_business_rules` (single row): `margin_floor_bps` (default 4000, null = not set), `margin_applies_to` (`quotes|visits|both`, default `both`), `playbook_confirmed_at`, `brief_hour_ny`. The 40% is the owner's number but still a setting; `no-hardcoded` style test fails if `0.4` or `4000` margin appears in code. (CLAUDE.md says the bid margin target of 30% is a placeholder in `pricing_rules`; the floor here is a separate, stricter rule, see conflicts.)
- `bot_playbook_scripts` (`key`, `bot`, `step`, `body`, `version`, `active`, `confirmed_at`).
- `bot_runs`: `id`, `bot`, `trigger` (`manual|event|daily`), `subject_type/subject_id` (lead, quote, visit or null), `idempotency_key` (unique), `status` (`started|ok|refused|failed`), `refusal_reason` (`kill_switch|budget|not_configured|bad_request|no_script|no_consent|...`), `est_micros`, `cost_micros`, `started_at`, `finished_at`. No prompts, no replies.
- `bot_drafts`: `id`, `bot`, `run_id`, `kind` (`first_reply|follow_up_d0|d1|d3|d7|d30|review_ask|membership_offer|review_reply|brief|margin_flag`), `lead_id`/`quote_id`/`visit_id` (nullable fks, ids only), `channel` (`sms|note|internal`), `body` (text; the draft), `original_body` (kept when edited), `status` (`proposed|approved|edited|queued|sent|dry_run|rejected|expired|blocked`), `reject_reason`, `block_reason` (`no_consent|stop|quiet_hours|rate_limit`), `script_key`+`script_version`, `dedupe_key` (unique, see section 7), `expires_at`, `decided_by`, `decided_at`, `message_log_id`. Phone and email are **not copied**; the send path joins from `contacts` by id at send time.
- `bot_events`: append-only log of state changes (draft id, from, to, actor, at), written inside the same functions. Surfaces the Activity page.
- `bot_triggers` queue for the new-lead event (or reuse `sync_queue` with a new `kind`; decide in step 6): `lead_id`, `due_at`, `claimed_at`, `done_at`, unique on lead id + kind.

Functions (all `private.*` SECURITY DEFINER, `set search_path`, role check first with `require_admin`, one transaction, a `finance_log` row with `entity = 'bots'` for settings, scripts and approvals; thin `public.*` invoker wrappers; **every optional argument `default null` and last**; no bare UPDATE/DELETE):

- `save_bot_settings`, `save_bot_rules`, `save_playbook_script`
- `bot_start_run(bot, trigger, subject..., idempotency_key)`, `bot_finish_run(run_id, status, cost_micros, refusal_reason default null)` (service_role only, called from server code after `callModel`)
- `bot_add_draft(...)` (service_role only; refuses a duplicate `dedupe_key` with KC010)
- `approve_bot_draft(id, expected_status, edited_body default null)` (checks version/status for KC001 stale, owner/admin KC004, empty or over-length body KC005; edited body must still contain no unfilled merge field)
- `reject_bot_draft(id, reason)`, `expire_bot_drafts()` (service_role, cron)
- `bot_claim_send(draft_id)` (service_role; defers to `ghl_claim_message` rules)

Error codes: KC001 stale (draft already decided), KC004 not allowed or wrong state, KC005 bad input, KC010 already exists (duplicate draft or run key).

## 5. Draft lifecycle

```
proposed -> approved (as is) --\
         -> edited (text changed, original kept) -> queued -> dry_run (default)  -> logged to message_log, nothing sent
         -> rejected                                        -> sent (only when send_mode = live and confirmed)
         -> expired (draft_expiry_hours, default 24; follow-up drafts expire at their next step)
                                  queued -> blocked (no consent / STOP / opt-out / rate limit); waiting (quiet hours) stays queued, no log row, retried
```

Rules:
- Approval is the only thing that moves a draft toward sending, and only owner/admin can approve; there is no auto-approve and no setting for one.
- On approval the server re-checks, in this order: draft still `proposed` and not expired (KC001), lead not already `won`/`lost` for follow-ups, `contacts.sms_consent`, `opt_outs`, STOP keyword in the lead's latest inbound (`isStopKeyword`), `decideSend` limits, `isQuietHours` (if quiet, keep `queued` until `nextSendTime`). Then `ghl_claim_message` claims with the draft's `dedupe_key`, so a double click or two tabs sends once.
- Send path: reuse `runOutbound`/`drainQueue`. Add a free-text template key (`bot_draft`) to `TEMPLATE_KEYS` and `ghl_due_messages`, or a sibling function; either way the dry-run default and the "live message must contain STOP" rule apply unchanged. Bot drafts do **not** set `first_response_at` unless a human approved it (a human approval counts as the human outbound text; the existing rule says automated templates do not).
- Switching a bot to live uses the same second-confirming-press pattern as templates on `/settings/integrations`. It ships dry-run for all bots.
- Internal drafts (Owner brief, Margin check) have `channel = internal`: approve means "acknowledged" and nothing is sent anywhere. The Owner brief is also readable without approval.
- Edits by the owner are kept as `original_body` and counted (for later tuning of the scripts), no model call is made on edit.

## 6. Data minimisation: what each bot may read

All bot code reads through server functions that return **fixed columns**, never `select *`, using the service-role client only inside `src/lib/bots/*` after the caller is authenticated (user session for on-demand, secret header for cron, or a database claim for the event). `import "server-only"`. No secrets reach a prompt. Keys: `XAI_API_KEY` and `CLEANING_ANTHROPIC_API_KEY`, set by the owner in `.env.local` and Vercel; this plan never asks for or shows them. Add `XAI_API_KEY` only if missing from `.env.example`. The old `ANTHROPIC_API_KEY` is MAKI's and is never read.

| Bot | May read | Never |
|---|---|---|
| Lead responder | First name, service type, zip (not street), preferred time, source, lead age, stage, quote total and line summary, the playbook script, business name; for a follow-up, days since the quote and whether the customer replied (boolean) | Last name, phone, email, address, other customers, payments, pay, other leads' text |
| Reviews & membership | First name, service type, date of the completed clean, whether the visit is recurring, the membership terms from settings, the review text the owner pastes for a reply | Phone, email, invoice amounts beyond the offer, cleaner identity or pay |
| Owner brief | The growth snapshot (`loadGrowthSnapshot` / `growth_inputs_for_bots`), counts of new leads, bookings, unanswered leads over SLA, failed syncs, overdue invoices (count and total cents), AI spend vs caps. Cash and profit only because the viewer is owner/admin | Any contact data, lead or decision text, secrets |
| Margin check | Quote or visit id, price, direct cost (cleaner pay snapshot, supplies if tracked), hours, the floor | Customer identity entirely (ids only) |

- A phone number is never put in a prompt. Personalisation uses first name only, filled by `renderTemplate` after generation (the model writes with `{first_name}` placeholders), so even the first name stays out of the provider call where practical. If the owner prefers a natural first-name prompt, that is a trade-off to confirm (open question).
- Logs and `bot_runs` hold ids, counts, model, cost, refusal reason. No prompt, reply, name, phone or email is logged or stored in run rows (`bot_drafts.body` is the only text and is owner-only RLS). Prompts are not stored; the "no content stored" rule from AI spend control still holds for the provider side.
- Draft text is treated as untrusted model output: length-limited, stripped of links except the app's pay link, must not contain unfilled `{}` fields, no promises of price or discount unless the script contains them (a post-check function `checkDraft` in `src/lib/bots/guards.ts`, pure and tested).
- Prompt injection: customer-written fields (notes, inbound messages) are not given to a bot in phase 1; a follow-up only gets a "customer replied: yes/no" flag, and a reply present sends the draft to a person with the label "Customer replied, read it yourself".

## 7. Triggers

**Phase 1, on demand.** "Run now" is a Server Action: `getUser()`, role check, zod-parse input, compute the estimate, `bot_start_run` with an idempotency key (bot + subject + minute bucket), call `callModel`, `bot_add_draft`, `bot_finish_run`. Result shows as a toast and `router.refresh()`.

**Phase 2, new-lead event.** The single place a lead is born is `private.create_lead_core` (shared by staff, the public form, bookings and GHL upsert). Put the hook there, **not** in app code and not as a timer: inside the core, insert one row into the bot queue (`lead_id`, `kind = first_reply`, unique so a duplicate-matching "reopened" lead on the same open lead does not queue twice) and return. The core never calls a model. Then a worker route `POST /api/bots/run` (service-role, secret header checked timing-safe, zod body of ids only, `runtime = "nodejs"`, `dynamic = "force-dynamic"`) claims the row (`update ... where claimed_at is null returning`) and runs the bot. It is fired right after the request that created the lead using `after()` from `next/server` (public form, staff add) and from the GHL webhook handler. Only a lead with consent on file and a phone gets an SMS draft; no consent gets a "Call this lead now" internal draft (the existing activity already exists, so the bot adds a suggested script, no text).
- 5-minute SLA: store `lead.created_at` and show "reply due in N min" on the draft; the queue sorts overdue first and the Command Center banner counts leads past 5 min with no draft approved. SLA is a target the owner sees, nothing escalates automatically. If the model is refused (cap, kill switch), the lead still shows in "no draft, needs a human" (the plan never swallows a lead).
- Caveat that must be told to the owner: leads from GoHighLevel arrive by webhook (near real time) but the safety-net reconcile is **daily** on Vercel Hobby (`vercel.json`: ghl-sync at 11:00). A missed webhook can therefore mean a draft arrives hours late. The queue stays correct; the 5-minute claim only holds when the webhook or form path delivers it. Moving the reconcile to every 5 minutes needs a paid plan and is not assumed.
- Quiet hours do not stop a draft being **created** at night; they only delay sending. An 8:30pm lead's draft is ready, and `nextSendTime` governs approval.
- Follow-ups (day 0/1/3/7/30): driven by the quote's `sent_at`. No timer per lead. The daily cron (below) lists quotes due a step today and creates drafts, at most one per (quote, step) via `dedupe_key = quote_id:step`. A quote that is won, lost, replied to, or opted out is skipped.

**Daily owner brief.** One cron entry in `vercel.json` (Hobby allows daily crons only; one is available only if the current three plus this do not exceed the plan limit, to be checked first, otherwise the brief piggybacks on the existing 09:00 `generate-visits` route as a second step). Cron route checks `CRON_SECRET`/bearer like the existing cron routes, runs the brief with `actor `{type:"bot", id:"owner_brief"}`, writes a draft with `channel = internal`, idempotent on `brief:<NY date>`. Time is fixed by what Hobby allows (once a day, not at an exact minute); the setting `brief_hour_ny` can only be honoured on a plan with finer control, so the page says "runs once a day" truthfully. The same cron also generates follow-up and review-ask drafts (one cron, several jobs, each idempotent) and calls `expire_bot_drafts()`.

## 8. Cost control

- `src/lib/bots/estimate.ts` (pure): per-run estimate from `worstCaseMicros(model, inputChars, maxTokens, cacheSystem)`, the same hold `callModel` reserves, so "up to $X" is a ceiling (same idea as `estimateSession` in the Roast Room). Shown beside every Run now button and on the queue for batch runs ("Draft 6 follow-ups: up to $0.03").
- Models: lead and review drafts `grok-4-fast`, `maxTokens` 300 for an SMS (hard limit 480 characters anyway); owner brief `claude-sonnet-5-5`, 900; margin explanation `claude-haiku-5-5`, 200. Use `cacheSystem` on playbook system prompts. The playbook/brief prompts are versioned `BOT_PROMPT_VERSION`; same input within 24h reuses the saved draft at no cost (same pattern as `PROMPT_VERSION` in the Roast Room).
- Features and actors: `feature` = `bots.lead_responder`, `bots.reviews_membership`, `bots.owner_brief`, `bots.margin_check` (lowercase slug, check the allowed pattern; if dots are not allowed use `bot_lead_responder`), `actor` = `{type:"bot", id:"lead_responder"}` etc. The `*` bot cap ($0.50/day, $5/month) applies to each bot separately; no new cap rows are created by us, and only the owner changes caps.
- Batch guard: a run never drafts more than N items (setting, default 10) so a backlog cannot spend a day's cap in one go; the rest stay on a "waiting" count.
- Refusal handling: `kill_switch` or `budget` -> run recorded as `refused`, no draft, a plain message ("Daily limit for this bot reached. It resets at midnight New York time"), the item stays in the "needs a human" list. `not_configured` (no `XAI_API_KEY`) -> the roster card says "Grok key not set; the owner adds it in Vercel and `.env.local`", nothing else. `AiProviderError` -> run `failed`, one retry on the next trigger, no loop. Refusal and failure cost nothing.
- Margin Check is cheap by design: the flag is free math; the model call happens only when a flag exists and the owner opens it (or at most one batched Haiku call a day).
- The Command Center AI-usage banner and `/settings/ai-usage` already show these; no new alert path.

## 9. The margin floor

- Setting `bot_business_rules.margin_floor_bps` (4000 means 40%), written by `save_bot_rules` (owner/admin, logged). Nothing in code mentions 40. A pure `src/lib/margin.ts`: `marginBps(priceCents, costCents)` and `isUnderFloor(...)` using the same definition as `src/lib/bids.ts` (margin = (price - cost) / price) so the two never disagree. Unit-tested including price 0, cost above price, floor unset (null means no flags, plainly shown as "Floor not set").
- Cost basis: cleaner pay snapshot on the assignment plus any tracked supplies; overhead and the owner's time are not allocated (same as projects, `src/lib/projects.ts`). Said on the screen.
- What it checks is an open question (quotes, visits or both). Default plan: both. A quote under the floor shows on the draft with the shortfall in dollars and the price that would reach the floor; it never edits the price (nothing changes a price on its own). A visit under the floor is flagged after it is scheduled or completed.
- Conflict to resolve: the bid builder's 30% margin target and "price below the floor needs a stored reason" (`bids.ts`, pricing rules) are for commercial bids and are a placeholder. The bot floor is a separate setting and does not edit pricing rules. If the owner wants one floor everywhere, that is a pricing-rules change and a separate task.

## 10. Testing

- Unit (Vitest, next to code), all with **fake providers** (`AI_XAI_BASE`/`AI_ANTHROPIC_BASE` pattern, ignored outside this machine; no real key): `margin.test.ts`, `bots/estimate.test.ts` (estimate equals the `callModel` hold), `bots/guards.test.ts` (unfilled merge field, link strip, length, STOP), `bots/prompt.test.ts` (prompts contain no phone, email, last name, address; assert on the built string), `bots/schedule.test.ts` (day 0/1/3/7/30 from NY time, DST, any machine time zone and `TZ=Pacific/Kiritimati`), `bots/lifecycle.test.ts` (allowed transitions), `bots/run.test.ts` (refusal reasons produce a `refused` run and no draft). Test that no file in `src/lib/bots` imports a provider SDK or reads a key (ESLint already enforces; add a check). Test that the margin floor is not hard-coded (like `no-hardcoded-tax.test.ts`).
- Route tests: `/api/bots/run` and the cron route: bad or missing secret, duplicate claim returns `200 {duplicate:true}`, invalid body 400 with flattened issues.
- SQL (`supabase/tests/33_bots.sql` ...): RLS (owner/admin read; staff, cleaner, anon get nothing), no write grants, `require_admin` on every public wrapper, KC001/KC004/KC005/KC010 paths, `default null` optional args work through the API role (not just as table owner), idempotent draft keys, approve of a stale draft, no phone or email columns on bot tables, the new-lead hook queues once and is unique.
- Browser e2e `npm run e2e:bots` (`e2e/bots.mjs`, same pattern as `e2e/board.mjs`/`e2e/ghl.mjs`): needs a build, fake xAI and fake Anthropic on localhost, fake GHL, temporary `seed+e2ebots-` users it deletes, test numbers `+1332555032x` (refuse to run if a real or demo contact owns one). Covers: roster and estimate, run now, queue approve/edit/reject, consent absent -> blocked, STOP -> blocked, quiet hours -> waiting, dry-run writes `message_log` and sends nothing, cap and kill-switch refusals, duplicate click sends once, staff and cleaner lockout, a new public-form lead creating one draft, the margin flag. Visual: every direction x theme at 1440 and 390 and add the screens to `e2e:screens` (contrast, overflow, layout shift).
- Before each commit: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` (and TZ run).

## 11. Build order (one commit each)

Each commit message ends with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

1. **Settings and rules schema.** `bot_settings`, `bot_business_rules`, functions `save_bot_settings`/`save_bot_rules`, SQL test 33. Proves: owner/admin only, logged, margin floor stored not hard-coded, defaults dry-run.
2. **Pure core.** `src/lib/bots/{lifecycle,guards,estimate,schedule}.ts`, `src/lib/margin.ts` and tests. Proves the math and rules with no DB and no model.
3. **Runs, drafts, events schema** and the approve/reject/expire functions; types regenerated; SQL test 34. Proves lifecycle, stale/duplicate codes, no PII columns, RLS.
4. **Bots section shell.** `/bots` roster, spend and guardrails, nav item; real data from settings and `ai_usage` only; no model yet. Proves screens in 6 theme/direction combos, owner-only.
5. **Margin Check** (cheapest, no customer text): margin flag screen and "Run now", Claude explanation behind `callModel`, fake-provider tests. Proves the full run path and refusal handling end to end.
6. **Owner brief on demand**, then daily cron entry. Proves snapshot-only reading, spend in the brief, idempotency per NY date.
7. **Playbook table and editor**, owner supplies scripts. Proves bots refuse without a script.
8. **Lead responder on demand**: queue page with approve/edit/reject, send via the GHL path in dry-run, consent/STOP/quiet-hours checks. `e2e:bots` first version. Proves nothing leaves without approval and checks apply.
9. **New-lead event** in `create_lead_core` plus `/api/bots/run`, SLA badge, "no draft, needs a human" list. Proves one draft per new lead from the form, staff add and GHL, plus the `create_lead_core` change in a migration reviewed on its own (shared by four entry points).
10. **Follow-ups day 0/1/3/7/30** in the daily job. Proves one draft per quote per step, skips won/lost/replied/opted-out.
11. **Reviews & membership** drafts and review-reply drafting.
12. **Live-mode switch per bot** (second confirm, "STOP" check) after the owner reviews dry-run output for a stretch. Not before.
13. Docs: add a "Bots rules" block to `CLAUDE.md` (when the owner says so), `.env.example` entry, retire or remove the prototype `/agents` sample data.

## 12. CLAUDE.md rules this plan must respect, and conflicts

Respected: all AI via `callModel`; keys owner-set only, `ANTHROPIC_API_KEY` never read; reserve-settle caps and kill switch; no content stored or logged; writes only through definer functions, `default null`, no bare UPDATE/DELETE; owner/admin only, cleaners never see it; GHL consent, STOP, opt-outs, quiet hours, dry-run default and second-press live switch; webhooks are notifications only (the bot does not trust payloads); no auth bypass (the worker route uses a secret header, never a login skip); no fake data on real pages; no unplanned feature work (prototype `/agents` stays hidden); tokens-only UI, 4 directions x 2 themes, AAA is only for crew; NY time; integer cents; tests use `+1332555xxxx`; apply migrations only to `lijsaulkeaqlriwqgxty`.

Conflicts or tensions to flag:
- The caps: four bots at $0.50/day can exceed the **global $2/day**; the global cap wins, so the last bot may be refused on a busy day. Owner decides whether to raise global (only the owner can).
- "Do not add other CRM syncs": we add none; we only use the existing GHL send path. Adding a free-text template key touches `ghl_due_messages`/`TEMPLATE_KEYS`, which the GHL rules treat as a tested copy; change it there, keep tests.
- The 5-minute reply claim vs the **daily** GHL reconcile on Vercel Hobby (section 7).
- Hobby cron limits: one daily call only; if the cron count or the plan is limited, piggyback.
- Margin: 40% floor (new setting) vs the 30% placeholder in pricing rules (section 9).
- Roadmap order lists "agent teams" after boardroom wiring; the owner has asked for it now, so it proceeds, but the elite items 1-8 do not.
- Brand rule: the Co-Authored-By line on every commit.
- Phone consent: a bot never flips `sms_consent`; the public form's consent rules (CONSENT_VERSION) are unchanged.
- No SMS wording or promises (price, discount, guarantees) may be invented by a bot; the script is the source, and the owner must review it (marketing and TCPA-style compliance is the owner's to confirm; this plan is not legal advice).

## 13. Open questions for the owner

1. Where are the sales playbook scripts (first reply, day 0/1/3/7/30, review ask, membership offer, review replies)? None are in the repo. Send them as text or a doc and we load them into the editor; bots will not draft without them.
2. Brand voice: formal or friendly, emoji or none, sign-off name (owner's first name or "the MAKI Clean team"), maximum length, anything never to say.
3. Which hours may a draft be sent: keep the existing 8am to 9pm New York, or narrower? Weekends?
4. Margin floor 40% on quotes, visits or both? Is margin = (price - cleaner pay) / price with no supplies or overhead? Does it also apply to recurring-plan quotes and discounts?
5. Membership offer: what is it (price, discount, terms), and when does it go out (after clean 1, 2, 3)?
6. Review ask: which link (Google, Thumbtack), after which visits, and do review-reply drafts get pasted in by hand (assumed) since nothing reads Google reviews?
7. Should bots see first names in prompts, or use placeholders only (the safer default in this plan)?
8. May the lead responder text a lead that has no consent on file? Plan says no: it drafts a call script only.
9. Raise the global AI cap above $2/day if the four bots should all be able to run on the same day?
10. Is the 5-minute target worth a paid Vercel plan (finer reconcile) or is webhook-only acceptable?
11. Delete or keep the hidden prototype Agent room and Data room?
12. Does the Owner brief also go by email or text to the owner, or stay on the page (plan: page only)?
