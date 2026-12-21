# Round 7: UI and diagrams tester report

**Method:** headless Chrome at 360, 1024 and 1280 px (`/tmp/tester-ux/r7*.mjs`). Screenshots: `/tmp/tester-ux/shots/r7/`. **Console errors: 0.** No sideways scroll.

| Area | R6 | R7 |
|---|---|---|
| Interactive diagrams | 9.5 | **10** |
| UI & visual design | 9.5 | **9.5** |
| Ease of use & accessibility | 9.5 | **10** |
| **Overall (as a study tool)** | 9.5 | **9.5** |

## Fixed (verified)
- **Route tangle.**
  - Pharma route: 39 step→step curves. The next 4 hops are solid with arrows; the rest are faint dotted lines.
  - Prerequisite edges fade out, and a key is shown.
  - Hovering or focusing a node brings its own prerequisite lines back.
  - It reads as a path now, not a mesh. The foundations-fast route (15 curves) is clean.
- **Route checklist (list view).**
  - Ordered list (40 and 16 items) with ✓, one NEXT pill and "Needs:" lines.
  - Off-route modules are folded at the end. No duplicate chips.
- **Phone panel.** The description is clamped to 2 lines, and More/Less toggles `aria-expanded`.
- **Tree fit.**
  - 1024 px: 990/990, 0 nodes cut off.
  - 1280 px: 1246/1246.
  - 360 px: pans and opens centred.
- **Regression.** All pass at all widths: predict-then-reveal (C1 lesson 1), quiz feedback, review, glossary and summary.

## Still stopping a 10 (polish)
1. **The tree view repeats the route as chips.**
   - At ≥720 px the "All 40 modules in order" chip list (~9 rows) sits above the tree and pushes it below the fold.
   - The numbered path already shows the order.
   - Fix: collapse it by default in tree view.
2. **Backward hops are long.** For example, 24 C7 (tier 4) → 25 G1 (tier 1). They are faint but add noise.
3. **Track filter chips stay visible with a route on.** What they do to the route list is unclear. Fix: hide them or add a note.

Fixing item 1 would bring UI and Overall to 10.
