# Crimson & Cream / Lacquer: design critique

Read-only review of the shots in `design/crimson-cream-shots/` against `docs/theme-crimson/PLAN.md`.
Note: `dashboard-crimson-cream-*` (19:05) predates the KPI band (cream KPI cards); `step3-command-center-*` (21:13) is current. `step3-*` is judged where they differ.

## Verdict
The shell and band are credible and distinctly not Glass Cyan. The weak part is everything below the band: it is one long stack of identical cream cards with the same title size, so the page has one focal point and then no rhythm. Crimson is controlled; gold is restrained on the band but leaks in two other places.

## 1. Hierarchy and focal point
- step3-command-center-crimson-cream-desktop: the band is the focal point and it works. But three things compete above it: the demo banner (full-width tan bar), the page title, and the replay strip. The H1 "Command Center" (about 36px) is the only large text; the band's $13,040 and $11,601 are bigger and gold/cream, so the eye goes banner, band, title. Good result, but the banner should not sit above the title permanently.
- The replay strip (bars plus 1x/2x/4x/Today) sits between title and band with the same visual weight as a card. It is a toy, not a decision aid. It pushes the band down 120px; on a 900px viewport only the band and the top of the pipeline are visible.
- dashboard-crimson-cream-desktop (full page): below the band, every card has an identical 18px title, identical padding and the same border. Money path, Growth goal, Revenue by channel, Cash forecast, GHL sync, Finance, Collected, Revenue 30 days, Needs attention, Overdue, Goals: 11 equally weighted blocks. Nothing says "read this first". The cash forecast warning ("Under the buffer in 30 days") is the most urgent item on the page and is a thin one-line card at row 4.

## 2. KPI band
- Gold hero ($13,040, step3 desktop): works. It is the only gold on the page that carries meaning, and it reads at roughly 7:1 on oxblood. The other three figures in cream correctly recede. Weakness: the hero is "Revenue this month" because it is second in order; the first column ("Jobs today: 2") is the leftmost and the first thing read. Consider leading with revenue or giving the hero cell more width.
- Diagonal cut: tasteful at desktop (one darker wedge crossing "Open leads" into "Outstanding"). Problem: the cut crosses the Open leads sparkline/figure region, and the dark wedge makes the "Outstanding" cell look like a different component. The edge does not align with a column divider, so it reads as an accident rather than a design move. Align the cut to the divider between columns 3 and 4, or start it from the right edge only.
- Phone (step3-command-center-crimson-cream-phone): the 54-degree wedge becomes a huge diagonal across two stacked tiles and cuts through the Revenue figure and its sparkline. The second tile looks cropped by it. On phone drop the wedge or reduce it to a corner. Stacking itself (one KPI per row, divider hairlines) is fine but each tile is about 150px tall: four tiles is 600px before any content. Use a 2x2 grid for the three small KPIs and keep revenue full width.
- Sparklines: the Open leads sparkline is a flat line with a dot (no variance, "0 new vs last week"). A flat line in a hero band is visual noise; show nothing or a dash when the series is constant.
- Delta chips: the red "-3 vs last Tue" and "$11,601 overdue" chips on oxblood are pink-on-dark-red; contrast of the red chip text on the band looks marginal. Crimson chips on a crimson band is the one place crimson is overused. Use cream-outline chips for negative on the band and keep red for cream surfaces.

## 3. Sidebar and header
- Sidebar (all step3/leads shots): oxblood with cream text, gold active bar and a darker active pill. Strong, and the logo plate is correct. Issues: (a) 130px of dead space between Settings and the user block on every page; (b) the active pill has a visible glow/soft shadow that looks "dark mode SaaS" against a flat oxblood; make it flat; (c) "OPERATE / BUSINESS" labels are about 10px muted pink on oxblood: check AA; (d) in the full-page dashboard shot the sidebar stops at the viewport (about 630px) and the page continues, which is either a screenshot artefact or a non-sticky sidebar. Confirm it is `sticky`/fixed.
- Header: the search bar plus ten colour dots plus three theme buttons in one pill. The ten-dot direction switcher in the primary header is the most "template/demo" element on screen: it is a settings control shown permanently on every page, and it crowds the search. Move it to Settings > Appearance (it already lives there) and keep only light/dark. On phone (dashboard-lacquer-phone) the dots crowd the logo and take about 170px of a 390px header.
- Breadcrumb "Home > Pipeline" appears on Pipeline and Roast Room but not on the Command Center (step3), so the search bar jumps position between pages (x=281 vs x=489). Layout shift between routes.

## 4. Typography and rhythm
- Manrope is used well for figures (tabular, heavy). But labels, card titles, and body are all 12-18px Manrope Regular with similar colour; there is no scale step between a card title (18px) and a section heading ("Finance, Dec", same 18px but outside a card). Add a clear 3-step scale: page 36, section 22 semibold, card title 15 semibold with small caps label above.
- Eyebrow labels (OPERATIONS, MONEY PATH, LEADS 01) are good and consistent, but the "01..05" numbers on the Ops pipeline cards are decoration with no meaning.
- "0 unassi..." truncated in the Crews pipeline card (step3 desktop, 1440): a clipped headline value in a flagship card. Shorten to "0 open" or wrap.
- Line length and spacing: 24px gaps between cards but 40px between the band and the next card; inconsistent vertical rhythm.

## 5. Density below the band
- Money path (five boxes plus Feeds in plus Needs attention) duplicates the band (Leads 30, Invoices $11,601) and "Needs attention" appears again as a right-hand card further down (dashboard shot). The same facts appear 3 times.
- Finance, Dec shows five tiles of $0 followed by a bar chart where Oct/Dec bars dwarf the rest: an empty-looking block that takes 400px.
- Revenue by channel streamgraph: the mirrored blob shape is the only expressive element, but it is mostly flat line (Oct-Dec empty) and the legend uses near-identical muted pinks and greys; series are hard to tell apart. Gold is correctly not used here.
- Needs attention (pink gradient card, dashboard shot): the only card with a tinted background, which is right, but it sits at the bottom right at y=1900 of 2576. It should be first under the band.

## 6. Colour discipline
- Crimson: sidebar, band, primary buttons, eyebrow labels, chart fills, links ("Leads & pipeline", "Invoices"), logo, bar chart (all pink-crimson), sparklines, replay bars, active column dots. That is more than "brand plus one action colour". The replay bars and the bar chart in plain crimson tint make the cream cards pink-heavy. Charts should lead with a neutral/ink series and use crimson for the one series that matters.
- Gold: on cream it is absent (good); in the band it is the hero and sparkline lines. Not leaking, but the Roast Room "Quick" chip and the demo banner use tan/amber that reads as gold-adjacent; the demo banner is a second warm yellow block competing with the band.
- Status colours: green ("Ahead of pace"), amber, red are all present in the same row as crimson buttons; red "Follow-up overdue" pills on the Pipeline (leads-pipeline-crimson-cream) are crimson-adjacent to the brand and to the New lead button. 30 of 30 leads show the same red pill, so it carries no signal (a data problem, but the UI should collapse it to a count in the header, which it already does: "30 follow-ups overdue").

## 7. Contrast and legibility
- Muted text on cream ("7 waiting on a reply", "Live counts", axis labels) looks about 4:1 and 11-12px; borderline. Lacquer: the same muted text on near-black wine reads a little better.
- Band "vs last Tue" chip text and the oxblood nav-section labels: check with the axe pass.
- Replay controls "1x 2x 4x Today" are pale grey on cream, low contrast and about 11px.

## 8. Tables and schedule
- Today's schedule (dashboard shot, bottom): the right column is clipped ("$240." / "PRI...") because the table is wider than its card and the right column is cut, not scrolled with an edge fade. Client names truncate ("Hudson Yards Design Partn..."). Status pills are fine. Density toggle icons are cryptic (two small squares, no label).
- Overdue invoices list: well built (name, invoice, days late, right-aligned amount) and the best-typeset block on the page.

## 9. Pipeline board (leads-pipeline-crimson-cream)
- Columns are 160px wide on a 1440 canvas: five narrow columns plus a "Lost" one, with empty gutter on the right (x=1225 to 1440). The board should fill the width. Cards are tall (about 180px) because each shows "No value yet" plus "Move..." on its own row; 30 cards of identical content. Remove "No value yet" when empty and put Move in an overflow menu.
- Empty columns ("Nothing here.") are plain text with no illustration or drop hint; acceptable but flat.
- "New lead" crimson button is the one strong action: correct.
- The page title block has a large gap before the button; the header row is lopsided.

## 10. Roast Room in the shell (roast-room-blend-crimson-cream, roast-room-blend-lacquer)
- It blends adequately: the room sits in a cream card, the CTA is crimson. But the card header ("Roast Room" 16px with stage chips) is a different type scale and a hard white strip with a separator, unlike every other page header (eyebrow plus 36px title). The embedded room has no PageHeader.
- The portraits' photorealistic 3D glow and their cool/blue backgrounds clash mildly with the warm cream; a warm cream vignette on the stage edge would help (do not alter portraits).
- "Quick" mode chip is a dark grey disabled-looking block next to the selected pink "Full council"; the unselected state reads as disabled.

## 11. Public pages
- public-book-crimson-desktop: the closed state is a 640px card at the top of an empty 900px canvas. Reads as an error page, not a branded one. Needs a phone number/CTA button (the copy says "call us" but gives no number or tel: link), vertical centring and a footer.
- public-lead-form-crimson-phone: no logo or brand at all, a lone card in the top-left, 700px blank below. The same copy "Please call us" with no number.
- public-login-crimson-desktop: the best public page: headline, wedge watermark, card. Problems: the 10-colour dot switcher appears on the login page (customers and crew see a theme picker); the faded wedge watermark bottom-left is cropped and reads as a rendering glitch; "New York City" hardcoded in the footer contradicts the project rule that no city is in code (the commit message says the login no longer names a city; the shot still shows it, so the shot may be stale or it is in a setting).

## 12. Phone (390px)
- step3-command-center-crimson-cream-phone: bottom nav (Home, Pipeline, Schedule, Invoices, More) is clear, active item has crimson top bar: good. The replay strip takes 160px above the band; the demo banner takes 80px; the band starts at y=465 of 844. Hide replay on phone or collapse to a one-row control and move the banner into More.
- Header dots crowd the brand (dashboard-lacquer-phone); remove from phone.
- Lacquer phone: tiles are dark wine cards with pink-outlined chips; coherent. Both themes lose the oxblood band on phone only if stacking is not full-bleed; they use a card inset 16px: fine.

## 13. Where it still looks like a template
1. The ten-dot switcher in the header and on login.
2. Eleven same-weight rounded cards, each with a title and a tiny grey subtitle.
3. Pill badges everywhere (Waiting, Healthy, Needs attention, Ahead of pace, Includes demo data): one card can show four pills.
4. Grid-paper background texture plus blurred blobs: the grid is on every cream surface and adds noise to a premium cream palette.
5. The "Money path 01 to 05" step cards with connecting lines: diagram for its own sake.

## What to cut
Direction dots from the header and login; the "01-05" numbers; the duplicate Needs attention strip inside Money path; the replay strip from the default Command Center view (put behind a "Replay" button); Finance tiles when all are $0 (show one empty state line); the sparkline when flat; the grid texture.

## Top 8 fixes, ranked
1. **Reorder the Command Center below the band: alerts first.** Move Needs attention (and the cash-under-buffer alert) directly under the band as a full-width, tinted alert row; demote Finance/Goals/GHL to a collapsed secondary section. `src/app/(app)/(office)/command-center/page.tsx`, `src/components/command-center/pipeline-map.tsx`.
2. **Remove the direction dot switcher from the header, login and phone header.** Keep light/dark only; direction stays in Settings > Appearance. `src/components/shell/top-bar.tsx`, `src/components/system/direction-switcher.tsx`, `src/components/shell/mobile-nav.tsx`, login page under `src/app/(public)` / `src/app/login`.
3. **Fix the band's diagonal and phone stacking.** Align the cut to a column divider, drop it on phone, use a 2x2 grid for the small KPIs, hide flat sparklines, change negative chips on oxblood to cream-outline. `src/components/command-center/kpi-band.tsx`, tokens in `src/app/globals.css`.
4. **Define a real type scale and card hierarchy.** Page 36, section 22 semibold, card 15 semibold, one primary card style and one quiet style (no border, no pill); give the hero cards (growth, cash) more weight than diagnostics. `src/app/globals.css`, `src/components/system/glass-panel.tsx`, `src/components/shell/page-header.tsx`.
5. **Rework the Pipeline board layout.** Full-width flexible columns, compact cards (drop "No value yet", move "Move..." into a menu), collapse the identical overdue pill into the column header. `src/components/system/kanban-card.tsx` and the leads board component under `src/components/leads`.
6. **Public closed states: brand them and give a way to act.** Centre vertically, add logo and a tel: button from business settings (not a hardcoded number), same treatment for `/book`, `/lead-form`; remove the login's cropped watermark and the hardcoded city. `src/app/(public)/book`, `src/app/(public)/lead-form`, login page, `src/components/system/empty-state.tsx`.
7. **Sidebar polish.** Flat active state (no glow), confirm sticky full-height, check AA on section labels, reclaim the dead gap (pin Settings and the user block, or add a "Today" mini-list); make the header layout identical on every page (breadcrumb on Command Center too). `src/components/shell/sidebar.tsx`, `top-bar.tsx`.
8. **Colour discipline in charts and tables.** Make the first series ink/neutral and crimson only for the highlighted series; fix the clipped schedule table (scroll with edge fade, shorter columns) and the truncated "0 unassi..." value; raise replay controls and muted text to AA. `src/components/system/area-chart.tsx`, `bar-chart.tsx`, `data-table.tsx`, `src/components/vault/replay.tsx`.
