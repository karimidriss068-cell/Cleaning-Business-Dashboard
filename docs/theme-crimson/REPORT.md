# Crimson & Cream design pass: report

Branch `design/crimson-cream`. Nothing pushed or deployed. One commit per step.

## What was built

| Step | Commit subject | Proof |
|---|---|---|
| 1 Tokens | Crimson & Cream (light) and Lacquer (dark) as one direction, the default; `/design/tokens` | `npm test` contrast pairs, SQL 10 (migration applied with the owner's approval) |
| 2 Shell | Oxblood sidebar with gold marker, cream header with breadcrumb, lacquer command palette, logo plate | `e2e:theme`, `e2e:screens` |
| 3 Command Center | KPI band: oxblood cut at 54 degrees into lacquer, one gold hero figure | `e2e:theme` (band, hero colour), screens audit |
| 4 Tables | Arrow-key rows, row tint, tabular numbers, scroll edges, saved views on Invoices; schedule no longer clipped | `e2e:theme` |
| 5 Forms | One danger-tint confirm dialog (five destructive actions), shared dollar field | `e2e:finance` 69/69, `e2e:growth` 98/98 |
| 6 Charts | Every area and bar chart can be read as a table | `e2e:theme` |
| 7 States and motion | 150/250/400 ms, 54-degree skeleton sweep, domino drop for saved views, in-shell error page | `e2e:theme` |
| 8 Public pages | Login, booking, lead form, pay and card pages take the look from tokens; city removed from the login | `e2e:screens` |
| 9 Quality loop | axe sweep added (`npm run e2e:axe`): 60 pages, 3 looks, 2 widths; three real findings fixed | axe: 0 serious or critical |

## Deviations and things not done

- **Logo:** still the existing wedge mark on a cream plate until the owner supplies the new one.
- **Danger colour:** a vermilion (not #C0262D) so an error never reads as the brand crimson; dark accent #D1315A for contrast.
- **View Transitions:** not enabled. Next.js 16.4.3 has no flag; they come with the upgrade (`docs/upgrade/NEXTJS.md`).
- **Saved views / keyboard rows:** only the shared Table and the Invoices list use them. Payouts, Crews, Projects and the Leads board are not table-based and were not converted.
- **Roast Room** keeps the owner's own portraits and layout; only its colours follow the theme. It is excluded from axe (the owner's app).
- Screenshots were reviewed by a separate read-only agent (`CRITIQUE.md`); its fixes are recommendations, not applied.

## Where we still trail
See `CRITIQUE.md`. Biggest open items: 11 equal-weight cards under the band (urgent cash alert sits low), the ten-dot direction switcher in the header, the band's cut crossing a cell and slicing the figure on phone, a real type scale, the Pipeline board density.
