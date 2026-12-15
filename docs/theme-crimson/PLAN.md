# Crimson and cream: plan (nothing built yet)

Written 2026-12-15 on branch `design/crimson-cream`, from the booking-page commit of `cleaning-platform`. No code has changed. Waiting for your "go".

## 1. What I found

**Tools I can use here.** WebSearch and a page-fetch helper (research only); the impeccable skill and its agents are installed under Cursor's plugin cache (impeccable, plus the finish and motion reviewers); the repo has its own Playwright audits. **Not available here:** Relume, Awwwards, Mobbin, Refero, Figma, Framer, Motion (not installed, or Cursor-agent-only). No `.cursor/skills` or `.cursor/agents` folder exists in this repo, and I found no `web-design-guidelines` skill or dataviz skill on disk. REFERENCES.md says which research is real and which is from general knowledge.

**The theme system.** One module, `src/config/brand.ts`, defines 9 "directions" (Glass Cyan, Glass Ice, Glass Titanium, Glass Midnight Violet, Glass Emerald, Vault, Titanium, Ocean, Midnight). Each has a `dark` and a `light` palette (36 colour fields each: canvas, surface, text, accent, status colours, sidebar colours, five chart colours) and glow/ambient effects. `src/lib/theme/tokens-css.ts` turns them into `--kc-*` CSS variables; `data-direction` plus the `dark` class pick the set; `globals.css` maps them to Tailwind names (`bg-surface`, `text-ink-muted`, `border-hairline`, `kc-enter`...). A cookie mirror (`kc-direction`) and a boot script give the right first paint. Fonts: Manrope is already loaded. Choices save per user in `user_preferences` (direction + theme).

**Tests that guard it.** `brand.test.ts` checks contrast, hue distance and "no gold" for every direction and theme; `default-direction.test.ts` pins the default; `npm run e2e:screens` audits every screen in every direction, theme and two widths (900 checks now).

## 2. How crimson fits in

- **One new direction, id `crimson`, label "Crimson & Cream".** Its `light` palette is Crimson & Cream and its `dark` palette is **Lacquer**. This fits the existing model (direction x light/dark) without inventing a second axis, and no existing id is renamed or deleted.
- **Palette mapping.** Your values map onto the existing fields: canvas, surface, surface-2 (`surfaceRaised`), hairline (`borderSubtle`), ink/ink-soft/muted (`text`, `textMuted`), crimson (`accent`, `primary`, `focus`), crimson-tint (`highlight`), status colours and tints, oxblood/lacquer (`sidebar*`), chart-1..5. New fields needed: `gold` (decorative on oxblood only), `onOxblood`, `onOxbloodMuted`, `lacquer`. The gold-only-on-dark rule is enforced by a test (extending the existing "no gold" test).
- **Contrast.** Every text pair in your table gets a test row, in both themes, failing the build on a regression (the existing `brand.test.ts` machinery).
- **Fonts.** Manrope 500-800 for display and body; tabular numbers for figures (already a utility).

## 3. Making it the default: one decision for you

The saved direction lives in `user_preferences.direction`, which has a **database check constraint** listing the allowed ids and a column default of `glass-cyan-dark`. A new id cannot be saved without changing that constraint, so "no migrations" cannot hold if crimson is to be saveable. Today there are only 8 saved preferences (5 titanium, 2 midnight, 1 glass-emerald): nobody sits on the Glass Cyan default, so changing the default affects no one's saved choice.

Options:
- **A (recommended): one tiny migration**, `20261216..._crimson_direction.sql`: add `crimson` to the check list and set the column default to `crimson`. App default in `brand.ts` follows, and `default-direction.test.ts` updates. Users with a saved choice keep it; users with no row get Crimson & Cream.
- **B: no migration.** Crimson works as the default for anyone without a row and is selectable, but choosing it can't be saved (the save fails the constraint); it would live only in the cookie and browser storage. Not recommended.

I will not touch the database without your word.

## 4. Logo

The file named in the brief (`MAKI_Logo_broom_transparent.png`) isn't on this machine. I found `MAKI_Logo.png` in `~/GitHub/MAKI/public/` and `~/Downloads/`. I need you to confirm which file to use (or drop the transparent one into `public/brand/maki-clean/`). Until then the current wedge mark stays. It will sit on a cream plate on the oxblood sidebar and never be recoloured or cropped.

## 5. Build order (one commit per step, checks after each)

1. **Tokens and registry.** Add `crimson`, the new palette fields, the contrast and gold tests, `/design/tokens` (admin only, noindex). Theme switcher with live mini previews, Crimson & Cream first and marked Default. Auto follows the system light/dark choice. (Plus option A if you approve it.)
2. **Shell.** Oxblood sidebar with the logo plate and a 3px gold active bar on lacquer, collapsible and remembered; header with breadcrumb, search and a command palette that runs actions (new quote, new visit, find client). The phone bottom bar and sheet.
3. **Operations home (Command Center).** The oxblood KPI band (radius 14, a 54-degree diagonal cut, one gold hero figure, sparklines and change vs last period), then cream cards: today's visits, problems (missing photos, ratings 3 or under, unfilled offers, failed charges), capacity. Only real data; where a source doesn't exist yet (ratings, photos, offers arrive in later rounds) the card shows an honest empty state.
4. **Tables.** One shared table: density toggle, sticky header, right-aligned tabular numbers, selected-row tint, icon-plus-word status badges, saved views, keyboard row navigation. Roll out to Invoices, Payouts, Leads list, Projects, Crews.
5. **Forms and money inputs.** Labels above, inline validation, destructive confirms on the danger tint (cents stay integers).
6. **Charts.** Series order, direct labels, grid colour, tooltip with exact values, "view as table" toggle on Growth and the Command Center.
7. **States and motion.** Skeletons with the 54-degree shimmer, finished empty/error states, 150/250/400 ms, one easing, 2px card lift, 1px button press, count-up once, domino-fall on save, View Transitions for route changes; all off under reduced motion.
8. **Public pages.** `/book`, `/lead-form`, pay and card pages get the same identity.
9. **Quality loop and report.** Screenshots at 1440, 1024, 390, 360 in Crimson & Cream, Lacquer and Glass Cyan; impeccable critique and finish/motion reviewers; axe on every route; a line per screen on where we still trail the references; `REPORT.md`.

## 6. Constraints I'll keep

Glass Cyan and every existing direction stay and stay switchable (their tests keep running). Crew routes stay isolated: shared tokens only. No invented numbers; demo rows keep the `5eed0000-` prefix. No AI calls are added. Not pushed. No `.env` reads.

## 7. Risks

- **Screens audit gets longer.** One more direction adds about 11% to an audit that already takes 35 to 40 minutes.
- **The oxblood band with cream text must hold on both themes and under Glass Cyan.** Components that assume "sidebar is the same hue family as the canvas" may need small fixes.
- **Gold is decorative.** A gold figure on oxblood passes contrast; the rule "never on cream" needs a lint-style test, not trust.
- **Danger vs crimson.** Vermilion for errors versus crimson for brand: icons and words always accompany it.
- **Router transitions** (View Transitions) are not supported everywhere; they must degrade silently.
- **Parallel work.** Round 2 (booking, hiring...) edits some of the same screens. Keep this branch short-lived and merge often.

## 8. Questions

1. Migration option A or B? (A recommended.)
2. Which logo file?
3. Should Round 2 (the booking card step and staff views) continue on `cleaning-platform` while this waits for your go? I assumed yes.
