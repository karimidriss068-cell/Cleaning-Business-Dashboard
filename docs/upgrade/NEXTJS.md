# Next.js upgrade plan (plan only, nothing has been run)

Written 2026-12-15 on branch `design/crimson-cream`. This is a separate step from design work: do it on its own branch, with its own commit(s). Nothing in this document has been executed. No install, build, test or e2e was run to produce it. Facts come from the registry and the pages cited at the end; anything not confirmed is marked **unverified**.

## 1. Target version and why

| | Version | Source |
|---|---|---|
| Installed | next 16.4.3, react / react-dom 19.2.4, eslint-config-next 16.4.3 (all exact pins), @types/react 19.2.17 installed (`^19`), typescript 5.9.3, eslint 9.39.4 | `package.json`, `node_modules` |
| npm `latest` | **next 16.5.2**, published 2026-12-15 (today) | registry dist-tags |
| Newest 16.4 patch | 16.4.6 (2026-11-09) | registry |
| Newer major | **None.** No 17.x on the registry. Cache Components is announced as the default in Next 17 (future) | registry, 16.4 blog |
| React | `react` `latest` is 19.3.1 (stable, includes `<ViewTransition>`); Next 16.4+ vendors React 19.3 for the App Router. next 16.5.2 peer range is `react ^19.0.0` | registry, React 19.3 post |
| Node | next 16.5.2 needs `>=20.9.0`; local is 24.14.0 | registry |

**Target: next 16.5.2, with eslint-config-next 16.5.2 and react / react-dom 19.3.1.** Reasons:

- 16.5.2 is the only release that closes the 8 advisories disclosed today (see section 2). 16.4.6 is only patched against the 3 November batch, so a stop at 16.4.6 would leave the build notice (or its successor) in place.
- It is a minor within 16.x, with no breaking changes listed in the 16.5 blog or the 16.5.2 release notes. The breaking changes in the version-16 guide were already absorbed when this repo moved to 16.x.
- Caveat: 16.5.2 is hours old. Fallback if it misbehaves in section 5: **16.5.1** is not patched for today's advisories, so the real fallback is staying on 16.5.2 and fixing forward, or 16.4.6 as an interim (it covers the November batch only). Re-check `npm view next dist-tags` right before starting for a 16.5.3.

Bump `react` / `react-dom` to 19.3.1 in the same change: it is the version the docs say View Transitions are stable in, and it keeps the client `react` import aligned with what Next vendors for the server. Whether Next 16.5.2 *requires* 19.3 on the client side is **unverified** (peer range allows 19.0+). If anything about React 19.3.1 misbehaves, the minimal fix is next + eslint-config-next only, leaving react at 19.2.4 and doing the React bump with the View Transitions follow-up.

## 2. The advisory, and what is fixed where

I could not read the exact notice text `next build` prints, so **which advisory ID triggers the notice is unverified**. Likely mechanism (unverified): Next 16.4 added `experimental.agentUpgrade`, default policy `'security'`, which reminds you at `next dev` / `next build` when a release fixes a known vulnerability affecting the installed version. That would also explain the notice being shown once and the first start in a series aborting. Do not silence it with `agentUpgrade: false` as the fix; the upgrade is the fix.

Advisories affecting 16.4.3 (all fixed by 16.5.2):

**Disclosed 2026-11-03, fixed in 16.4.5** (7, all Medium). Mostly Cache Components / `use cache` (GHSA-vc7v-qv4w-wrv8, -vvgp-ww4w-46vf, -mfr8-8qww-v76h, -rhh4-g77r-r9qj), plus SVG rejection bypass in the image optimizer (GHSA-7qx7-33qx-rqx2), HttpOnly cookie exposure on Edge route handlers (GHSA-f3mh-rxg3-f5g2), cross-client response injection in self-hosted apps behind some reverse proxies (GHSA-pc58-hwjq-p385). This repo does not use `use cache`, Edge routes or `next/image`, and deploys on Vercel, so most do not apply. (The SVG one applies to any app exposing the built-in `/_next/image` optimizer; low practical risk here.)

**Disclosed 2026-12-15, fixed in 16.5.2** (8; affected ranges confirmed for three, the rest from the release page only):
- GHSA-4f2j-f7g9-g3gf, High 8.2: Vercel-hosted App Router apps can leak platform credential headers when a Server Action redirects to a same-app route that redirects onward to an external URL. Affected 16.0.0 to 16.5.1. No workaround. **Relevant: this repo is on Vercel and uses Server Actions.** Check for any action that `redirect()`s to a route that itself redirects externally (see section 5).
- GHSA-88fg-wmqf-r2vf, High 8.2: unauthenticated HEAD requests to a streaming Route Handler (for example SSE) that exports `GET` but not `HEAD` make the server accumulate memory until it dies. Self-hosted. Affected 16.0.0 to 16.5.1. Workaround: export a `HEAD` handler returning no body. **Relevant to the board-room SSE route** (section 4).
- GHSA-v3w4-h9c5-whmh, Moderate 6.9: `proxy`/middleware authorization that depends on conditional query matchers can be bypassed with duplicate query parameters. Affected 16.0.0 to 16.5.1. Here `src/proxy.ts` matches by path regex only (no `has`/query matchers) and CLAUDE.md already says it is UX, not a security boundary, so exposure is low.
- GHSA-rq6j-fh97-5944 (High): unsafe `distDir` exposes build artifacts and Server Action encryption keys. This repo does not set `distDir`.
- GHSA-8887-pcm3-cj28 (High, TIFF) and GHSA-7v27-pfr2-q832 (High, self-hosted) image-optimizer denial of service.
- GHSA-v7pf-f7p7-pj9g (Moderate): XSS via cross-origin link prefetch (App Router). Applies to any App Router app.
- GHSA-ccxq-p9j9-rxm5 (Moderate): Turbopack font fetching trusts compromised CAs. This repo uses `next/font` (`src/lib/theme/fonts.ts`), so build-time font fetching is affected.

Version ranges and CVE IDs for the five advisories not individually opened are **unverified**; the release page only listed IDs and severity.

## 3. Breaking changes and deprecations between 16.4.3 and 16.5.2

From the 16.5 blog, the 16.5.2 release page, and the version-16 upgrade guide (lastUpdated 2026-12-15): **no breaking changes are listed for 16.5.0 to 16.5.2.** I could not read the 16.4.4, 16.4.5, 16.4.6, 16.5.0 and 16.5.1 changelogs individually (GitHub release search returned only 16.5.2), so a **per-patch regression check is unverified**; the build and e2e gates below are what cover it.

Behavior and config changes in 16.5 that could touch this repo:

| Change | Touches us? |
|---|---|
| Turbopack builds much faster / less memory; on-disk cache format changes | Expect `.next` cache rebuild on first run; delete `.next` before the first build to avoid a stale-cache false signal |
| Turbopack GC (`turbopackGc`) now on by default | No config needed; if dev behaves oddly, this is the first suspect |
| `experimental.lockDistDir` removed in 16.5.0 | We do not set it |
| `experimental.viewTransition` removed in **16.3.0** (already gone in 16.4.3) | Matches the installed behavior; see section 7 |
| `experimental.appNewScrollHandler` removed in 16.4.0 | We do not set it |
| Turbopack cross-deployment `use cache: remote` keys | We do not use `use cache` |
| `next build` can write a bundle report (`--analyze`) | New, optional |
| `@next/eslint-plugin-next` 16.5.2 with `eslint-plugin-react-hooks ^7.1.0`; v7 recommended rules (for example `react-hooks/set-state-in-effect`) are errors | **Likely lint churn.** Whether 16.4.3's config already carried v7 is **unverified**; compare `npm run lint` output before and after (record the baseline first) |
| `eslint-config-next` peer: `eslint >=9`, `typescript >=4.8.4 <6.1.0` | OK with eslint 9.39.4 and TypeScript 5.9.3 |

Already settled in this repo (so listed only to close them out; each confirmed by reading the repo, not by running it):
- `src/proxy.ts` already uses the `proxy` name and `export function proxy`. The `edge` runtime is not allowed in `proxy` (Node only), which matches it (it calls Supabase `getSession`). No `middleware.ts` exists.
- Async request APIs: sync access was removed in 16.0. A grep found no un-awaited `cookies()`/`headers()` in app code (the only `headers()` hit is a test helper in `src/lib/booking-server.test.ts`, unrelated to `next/headers`). `typecheck` and `build` will catch any remaining ones; there is no need for the codemod unless they fail.
- `turbopack.root: __dirname` in `next.config.ts` is a supported option (`turbopack.root` documented, still current).
- `headers()` config in `next.config.ts` (`Content-Security-Policy: frame-ancestors` on `/lead-form`): standard config, no change documented. Re-verify the header in section 6.
- `next/font`: used (`src/lib/theme/fonts.ts`); `next/image` is not imported anywhere in `src/` (grep), so the image default changes (quality, minimumCacheTTL, local patterns) do not apply.
- Route handlers all set `runtime = "nodejs"` and `dynamic = "force-dynamic"` (the `1099` route, `growth/snapshot`, `public/leads`, `public/bookings`, webhooks `ghl` and `stripe`, crons `generate-visits`, `invoice-overdue`, `ghl-sync`); `maxDuration = 60` on two crons. Route segment config of this shape is unchanged. Note `cacheComponents` is **not** enabled and must stay off for this upgrade (enabling it is not a rename, and the 16.4 blog calls it the future default for 17).
- `revalidateTag` / `unstable_` APIs: no hits in `src/`.
- No `webpack` config, no `eslint:` key in `next.config.ts`, no AMP, no `serverRuntimeConfig`.

## 4. Repo-specific items to verify

1. **`src/app/board-room/[[...path]]/route.ts` is not on this branch.** The file does not exist in the `design/crimson-cream` working tree, there is no `e2e:roast-room` script in `package.json`, and `e2e/` has no roast-room file. A read-only `git log -S"board-room"` showed it was added in commit 440d276 ("Roast Room: the owner's roast-room repo ... served at /board-room ... streams ...") and later commits replaced parts of it, so it lives on another branch (probably `board/roast-room-import` or `cleaning-platform`; I did not check which). I could therefore not read it, and the description in the task (SSE stream, reads vendor files with `fs`) is taken from the brief, not from the code. **Decide first where this upgrade runs.** If the board-room route is meant to ship, do the upgrade on the branch that contains it, or merge the design branch first. The items below apply to that route once it is present:
   - Add an exported `HEAD` handler that returns `new Response(null, ...)` with the same status and headers (GHSA-88fg-wmqf-r2vf workaround). 16.5.2 fixes the root cause, but the handler is cheap defence and stops relying on the framework for it.
   - SSE through a catch-all `[[...path]]` route: confirm `dynamic = "force-dynamic"`, `runtime = "nodejs"`, no buffering (a `ReadableStream` response with `Cache-Control: no-cache, no-transform`), and that the client abort (`request.signal`) closes the producer. Compare stream timing before and after.
   - **Turbopack file-tracing warning in `next build`.** I could not read the warning text, so its exact wording is **unverified**. The usual cause (general Next/Turbopack behaviour, not confirmed for this file) is `fs.readFile` / `path.join(process.cwd(), ...)` with a path built at runtime, which makes the tracer treat a large part of the project as a dependency of the route. Capture the exact warning text from the **pre-upgrade** build output, then compare after. Typical remedies, to try only if the warning persists and only after confirming against the docs for 16.5.2: narrow the path to a fixed literal directory, add `/*turbopackIgnore: true*/` on the dynamic part (unverified that the comment syntax still applies in 16.5.2; check the "Turbopack file tracing" / `outputFileTracingIncludes` docs), and declare the vendor directory with `outputFileTracingIncludes` so it is bundled on Vercel. Do not leave a warning-free build that silently omits the vendor files in production: after the build, confirm the route still reads them under `next start`.
   - A vendor path read with `fs` must resolve identically under `next start` and on Vercel (`process.cwd()` differs from `__dirname`). Test with `next start`, not only `next dev`.
2. **`src/proxy.ts`**: matcher is one path regex excluding `_next/static`, `_next/image`, `favicon.ico` and image extensions. Confirm after upgrade that `/login`, `/api/webhooks/*` and `/api/cron/*` still behave as today (webhooks and crons are called without a session; the proxy must not redirect them). `updateSession` lives in `src/lib/supabase/middleware.ts`; it uses `@supabase/ssr` cookie handling that depends on the `NextRequest`/`NextResponse` cookie API, which is unchanged in the docs read, but a login/refresh round trip is the real test.
3. **`next.config.ts`**: `turbopack.root` and the `headers()` for `/lead-form`. Confirm `curl -I /lead-form` shows `Content-Security-Policy: frame-ancestors ...` (and `e2e:intake` covers the embed).
4. **`vercel.json`**: three daily crons (`/api/cron/generate-visits` 09:00, `invoice-overdue` 10:00, `ghl-sync` 11:00 UTC). Nothing Next-version-specific. Check each route still authenticates with its bearer secret and returns 401 without it (a manual `curl`, section 6).
5. **`package.json` scripts**: `build` is `next build` (Turbopack default), `lint` is `eslint` (no `next lint`, already migrated), `dev` is `next dev`. No `--turbopack` or `--webpack` flags to change. `next lint` and the `eslint` config key are gone in 16; neither is used.
6. **`eslint.config.mjs`**: imports `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript` as flat config. Same entry points in 16.5.2 (unverified for the subpath exports; `npm run lint` will fail loudly if they moved). The custom `no-restricted-imports` / `no-restricted-syntax` AI-provider rules are ours and unaffected.
7. **Server Actions that redirect** (GHSA-4f2j-f7g9-g3gf): grep `redirect(` in `src/app/actions` and `src/app/**/actions.ts` and list any that target a route which itself redirects to an external URL (for example a pay or card link). Fixed by the upgrade regardless; this is just to know if exposure existed.
8. **Public token pages** (`(public)/{pay,card,book}`) and `(print)`: render under the new `<Link>` prefetch handling (XSS-via-prefetch fix). Open one of each.
9. **Fonts**: `src/lib/theme/fonts.ts` uses `next/font`; the Turbopack font-fetch CA change should be invisible, but a build with no network or a corporate proxy could now fail. Note the build environment (local and Vercel).
10. **Vercel project settings** (not in repo, **unverified**): Node.js version must be 20.9+ (22 or 24 is expected), and the Next.js framework preset should auto-detect. Add `"engines": {"node": ">=20.9"}` to `package.json` only if it is not already set in the Vercel project; currently there is no `engines` field and no `.nvmrc`.
11. **Lockfile**: the repo notes a stray `package-lock.json` in the parent home directory (hence `turbopack.root`). Use `npm install` from the repo root and check that only this repo's `package-lock.json` changes. `package-lock.json` and `package.json` are already modified (uncommitted) on this branch: commit or stash those first so the upgrade diff is only the upgrade.

## 5. Risk list, ranked

1. **Lint regressions from react-hooks v7 rules** (eslint-config-next 16.5.2 pulls `eslint-plugin-react-hooks ^7.1.0`). Most likely visible diff; blocks the "0 lint errors" rule. Fix the code, or downgrade a rule to `warn` temporarily with a tracked note (the upgrade guide shows how). Do not disable silently.
2. **A 16.5.2 regression** (hours old; only the release page was visible to me). Mitigation: full gate sequence below, rollback plan in section 8.
3. **board-room streaming route** (if present on the branch being upgraded): SSE behavior, the `fs` vendor reads under tracing, and the new HEAD handling. Highest-impact functional risk, but the route is not on this branch.
4. **Turbopack output / cache changes** (build 2x faster, GC on, cache format): stale `.next` can mislead. Clear `.next` first.
5. **Cookies/session through `proxy.ts`** (Supabase refresh): every e2e logs in, so the suite covers it.
6. **React 19.2.4 to 19.3.1** (if bumped together): effect/hydration differences in `framer-motion`, `recharts`, `@base-ui/react`, `sonner`, `next-themes`. `e2e:theme` and `e2e:screens` are the guard. Compatibility of these libraries with React 19.3 is **unverified** (all declare `react ^19`-style peers as far as I know, not checked here).
7. **@types/react**: installed 19.2.17 has no `ViewTransition` in `index.d.ts` (only in `canary.d.ts`). `@types/react` latest is 19.3.4; whether it exposes `ViewTransition` in the main typings is **unverified**. Bump `@types/react` and `@types/react-dom` with React; run `typecheck`.
8. **Security-notice behavior**: after upgrading, the notice should stop. If it still prints on 16.5.2, copy the advisory ID and re-check; do not hide it with `agentUpgrade: false`.

## 6. Procedure

Run each step in order and stop on the first failure. Never run two e2e scripts at once (they share ports and demo data). CLAUDE.md applies throughout: only the cleaning Supabase project (`lijsaulkeaqlriwqgxty`); the e2e scripts use it through `.env.local`, so first confirm `.env.local` does not point at `dpmgeqxwufqcwboprckw` (look at the project ref only, never print keys).

1. **Pre-flight.** Commit or stash the pending `package.json` / `package-lock.json` changes. Record baselines on the current 16.4.3: `npm run typecheck`, `npm run lint` (note the warning count), `npm test`, and save the full `next build` output, especially the Turbopack file-tracing warning text and the security notice. Re-check `npm view next dist-tags.latest`.
2. **Branch.** `git switch -c chore/next-16-5` from the branch that carries what you intend to ship (see section 4, item 1). Keep it separate from design commits.
3. **Bump together.** Edit `package.json`: `next` and `eslint-config-next` to `16.5.2` (exact, as today), `react` and `react-dom` to `19.3.1` (exact, as today), `@types/react` / `@types/react-dom` to the newest `^19`. Then one `npm install` at the repo root to regenerate `package-lock.json`. Do not use `--force` or `--legacy-peer-deps`; a peer conflict is information, report it. Check `git diff --stat`: only `package.json` and `package-lock.json`.
4. **Clean.** `rm -rf .next` (the cache format changed).
5. **Build twice.** `npm run build` once (the notice may still abort the first start in a series; if it prints a notice, copy it verbatim), then `npm run build` again. The second must complete with no advisory notice. Compare against the baseline: same route table, no new warnings, file-tracing warning unchanged or better.
6. **Typecheck, lint, unit tests.** `npm run typecheck`, `npm run lint` (0 errors), `npm test`. Also `TZ=Pacific/Kiritimati npm test` (CI runs it).
7. **Smoke** with `npm run dev` and `npm run start` (after a build): `/login` loads, sign in, Command Center, a crew page on a phone viewport; `curl -I` on `/lead-form` for the CSP header; `curl` each `/api/cron/*` and `/api/growth/snapshot` without a secret and expect 401/403, never a redirect to `/login`.
8. **e2e, one at a time**, in this order (cheapest and most UI-wide first). Each needs a build first where its header says so; logins come from `.env.local`.
   1. `npm run e2e:theme`
   2. `SCREENS_DIRECTIONS=<one direction> npm run e2e:screens` (limit to one direction first; if clean, run one more direction or the full matrix once at the end; the full run is 4 directions x 2 themes x 2 widths)
   3. `npm run e2e:roast-room` **(script does not exist on this branch; run only if it is on the branch being upgraded, and also `e2e:board` if present)**
   4. `npm run e2e:finance`
   5. `npm run e2e:growth`
   6. `npm run e2e:crew`
   7. `npm run e2e:intake`
   8. `npm run e2e:ghl`
   9. `npm run e2e:ai`
   10. `npm run e2e:bids`
   11. `npm run e2e:leads`
   12. `npm run e2e:booking`
   Optionally also `e2e:vault`, `e2e:board`, `e2e:axe`, which exist in `package.json` and cover the shell, Roast Room replay and accessibility. Any failure: re-run once on 16.4.3 (stash the upgrade) to see whether it is pre-existing before blaming the upgrade.
9. **Commit.** One commit for the dependency bump and lockfile (and a separate one for any code fixes the upgrade forced, for example lint). Message ends with the attribution line required by CLAUDE.md. Push and let CI (`typecheck`, `lint`, `test`, `build`, plus the Kiritimati test run) pass before merging.
10. **Deploy.** Merge, then watch the Vercel preview first. Confirm the preview build prints no advisory notice and that all three crons still show in Vercel (they run daily; the `ghl-sync` note about Hobby limits is unchanged).

## 7. Manual re-verification after the upgrade

- Sign in and out; sign in as owner, staff and cleaner; a deep link to a protected page while signed out lands on `/login` and comes back.
- Pay and card token pages, the booking form and the lead form (also embedded in a test page through `/embed.js`; the frame-ancestors header must still allow it).
- A Stripe test webhook delivery and a GHL webhook (the e2e scripts do this with fakes; no live call needed).
- Printable invoice (`/invoices/[id]/print`) and the 1099 CSV download (route handler, `Content-Disposition` intact).
- Command Center charts, Growth, Schedule drag, Pipeline drag (dnd-kit), toasts, theme switch in all 4 directions and 2 modes (`next-themes` + hydration).
- Roast Room page and (if on this branch) `/board-room`: stream starts, ends, can be aborted; `HEAD` returns no body.
- Browser console: no hydration warnings, no new React warnings.
- Vercel function logs for 24 hours after deploy: no new errors from cron routes.

## 8. Rollback

- Before merge: abandon the branch; `main`/`design/crimson-cream` are untouched.
- After merge, before deploy: revert the dependency commit (`git revert <sha>`) so `package.json` and `package-lock.json` return to 16.4.3 / react 19.2.4; `npm ci`; rebuild.
- After deploy: use Vercel's "Instant Rollback" to the previous deployment (no code change needed), then revert the commit.
- No database or env change is part of this upgrade, so there is nothing to undo there.
- Note rolling back to 16.4.3 re-opens the advisories and the build notice; an interim stop at **16.4.6** (patched for the 3 November batch only) is the middle option if 16.5.2 proves unstable. Pin it exactly; do not use `^`.

## 9. Follow-up: enabling View Transitions (separate change, after the upgrade is merged and stable)

Findings:
- `experimental.viewTransition` **no longer exists** in the target. It was introduced in 15.2.0 and **removed in 16.3.0** ("Remove the flag. View transitions work in the App Router without configuration"). That matches the installed 16.4.3 rejecting it in `next.config.ts` types. Do not add it; nothing in `next.config.ts` is needed.
- What is needed instead (from the Next view-transitions guide and the React 19.3 post): `import { ViewTransition } from 'react'` (stable in React 19.3; the guide says "React 19.3 includes the `<ViewTransition>` component and `addTransitionType` API"). It animates only for Transitions, `<Suspense>` reveals and `useDeferredValue`; in Next, `<Link>`, `router.push()` and `router.replace()` navigations are transitions, so it fires automatically. Browser Back/Forward do not animate. `<Link transitionTypes={[...]}>` and `router.push(..., {transitionTypes})` tag a navigation. Browser support: Chromium 125+ and recent Safari/Firefox; unsupported browsers just navigate normally.

What a route cross-fade would need in this repo (a plan, not a recommendation to build now, and only if the owner approves, since CLAUDE.md forbids unplanned feature work):
1. Wrap each `page.tsx` content (not the layout; layouts persist, so enter/exit never fire there) in `<ViewTransition enter="auto" exit="auto" default="none">` (names and props per the guide), or a single shared client wrapper component used by pages. Put it inside the `(app)` shell so the sidebar and header stay still; give the header a `view-transition-name` and neutralize its group animation as in the guide.
2. CSS in `src/app/globals.css` (tokens only, per DESIGN.md): `::view-transition-old/new(.class)` durations from the existing motion tokens (150/250/400 ms), `::view-transition { pointer-events: none }`, and a `prefers-reduced-motion: reduce` block that sets durations to 0 (CLAUDE.md requires every effect to be instant under reduced motion).
3. Keep opacity/transform only (no layout shifts). Check it does not collide with the existing `kc-enter` page reveal and framer-motion entrances (double animation); one of them must yield.
4. Types: `ViewTransition` must be present in the installed `@types/react` (unverified for 19.3.4; the 19.2.17 currently installed has it only in `canary.d.ts`).
5. Test: add the check to `e2e:theme` or `e2e:screens` (no overflow, no layout shift, reduced motion) across all 6 theme combinations at 1440 and 390; the existing "Design step 7" commit message already notes View Transitions waited for this upgrade.
6. Known limits: Back/Forward and `router.refresh()` will not animate; a destination that suspends into a fallback animates as an enter, not a morph; Suspense content already cached can animate unexpectedly (React's own caveat).

## Sources

- Registry (read directly): https://registry.npmjs.org/-/package/next/dist-tags, https://registry.npmjs.org/next (versions and publish times), https://registry.npmjs.org/next/16.5.2 (engines), https://registry.npmjs.org/eslint-config-next/16.5.2 (peers/deps), https://registry.npmjs.org/-/package/react/dist-tags, https://registry.npmjs.org/@types/react
- Next.js 16.5 release post (2026-12-02): https://nextjs.org/blog/next-16-5
- Next.js 16.4 release post (2026-10-06; `agentUpgrade`, React 19.3, Cache Components): https://nextjs.org/blog/next-16-4
- Version 16 upgrade guide (includes the removed-flags table for `experimental.viewTransition`): https://nextjs.org/docs/app/guides/upgrading/version-16
- View transitions guide: https://nextjs.org/docs/app/guides/view-transitions
- Turbopack config reference (`root`, version history): https://nextjs.org/docs/app/api-reference/config/next-config-js/turbopack
- v16.5.2 release (8 advisories): https://github.com/vercel/next.js/releases/tag/v16.5.2
- Advisories opened: https://github.com/vercel/next.js/security/advisories/GHSA-4f2j-f7g9-g3gf, https://github.com/vercel/next.js/security/advisories/GHSA-88fg-wmqf-r2vf, https://github.com/vercel/next.js/security/advisories/GHSA-v3w4-h9c5-whmh
- November 3 batch (fixed 16.4.5): https://www.netlify.com/changelog/2026-11-03-nextjs-security-vulnerabilities/
- React 19.3 post: https://react.dev/blog/2026/09/09/react-19-3

Not confirmed: the exact text and advisory ID of the build notice; the file-tracing warning text and the board-room route code (not on this branch); advisory ranges for five of the eight December advisories; changelogs for 16.4.4 to 16.5.1; @types/react 19.3.x typings for `ViewTransition`; library compatibility with React 19.3; Vercel project Node setting.
