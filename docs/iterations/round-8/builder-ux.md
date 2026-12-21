# Round 8: UX builder

Addresses `docs/iterations/round-7/tester-ux.md`. Files changed: `site/js/app.js`, `site/css/app.css` (a round 8 block at the end), and the new `tests/round8.test.mjs`.

## Changes
1. **Route steps folded (item 1).**
   - In the tree view, the 40-step chip list is now a closed `<details>` labelled "Show all 40 steps" (or "Show all 16 steps"). Once opened, the label reads "Hide the 40 steps".
   - The compact summary is the "0 of 40 passed" progress, shown on the route header row, and the "Next on this route" card.
   - The list view is unchanged: its checklist already gives the full order.
2. **Route panel tightened.**
   - The route description is clamped at every width: 1 line from 721 px up, 2 lines on phones, with More/Less.
   - The More toggle and "Show all steps" share one row (`.route-foot`).
3. **Track filters with a route (item 3).**
   - While a route is selected, the track filter chips are hidden and reset to "All tracks".
   - The state key moves into the toolbar row beside the Tree/List switch, so it no longer needs its own row.
   - Clearing the route restores the chips and the state key.
4. **Phones (≤720 px) with a route on.**
   - The page intro text and the stats row are hidden; the route panel already carries the progress, and Review is in the bottom nav.
   - The route header puts "Learning route" and the progress on one line.
   - The next-step card keeps its button inline.
   - The state and route keys are smaller.
   - The "hover to see prerequisites" hint is hidden (it does not apply on touch).
   - The calm stats row (no route) is now a compact 3-column row instead of 3 stacked cards.

Not done: item 2 (long backward hops such as C7→G1). This would need a route-order or layout change. They are already faint.

## Verification
Headless Chrome (`/tmp/pw/r8/t.mjs`, `/tmp/pw/r8/sw.mjs`) covered 360, 1024 and 1280 px × {no route, pharma, foundations-fast} × {tree, list}. **Console errors: 0.** No sideways scroll anywhere.

Where the tree (or route list) starts, in px from the top of the page:

| Width (viewport height) | Route tree, before | Route tree, now | Route list, now |
|---|---|---|---|
| 1024 (768) | 768 | 600 | 571 |
| 1280 (800) | 746 | 600 | 571 |
| 360 (740) | 1128 | 565 | 520 |

Tier 0 nodes are visible on load at all three widths.

Also checked:
- Toggling the details opens all 40 chips.
- Filter → route → list → clear route correctly resets the chips, the legend and the key placement.
- More toggles `aria-expanded`.

Commands, all pass:
- `node --test tests/`: 60 pass, 0 fail.
- `node scripts/validate.mjs`
- `node scripts/build.mjs`

Screenshots: `/tmp/pw/r8/*.png`.
