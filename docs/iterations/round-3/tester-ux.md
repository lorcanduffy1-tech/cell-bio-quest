# Round 3 — UI & diagrams tester report

**Method:** headless Chrome at 360 and 1280 px, using `vis.mjs`, the builder's `r3m.mjs`, and the new `r3.mjs` and `r3t.mjs` (all in `/tmp/tester-ux`). Screenshots are in `shots/r3-*.png` and `shots/vism/`. No console errors.

| Area | R2 | R3 |
|---|---|---|
| Interactive diagrams | 8 | **9** |
| UI & visual design | 8 | **8.5** |
| Ease of use & accessibility | 8 | **9** |
| Game feel | 8 | **8** |
| **Overall** | 8 | **8.5** |

## Fixed (verified)
- **Item 1, bespoke diagrams on phones.** All 20 now have labels ≥ 11.5 px at 360 px (was 4–8 px), with no overlaps and no page-wide scroll.
  - The Fit/Readable toggle works (`r3-m-fork-fit.png`).
- **Item 2, flow labels.** c2-2-3 labels no longer collide; S2 is no longer cut off.
- **Item 3, RTK cascade.** Arrows have room, there is a bracket for the cascade, and the help text is 2 lines.
- **Item 4, replication fork.** The strands no longer cross and the enzymes no longer overlap.
- **Item 6, mobile player.** No top band; the footer is pinned to the bottom (`r3-m-player.png`).
- **Items 5 and 8.** KM help merged; checkpoint labels inside cells.

## Still open (with repro)
1. **The pan doesn't follow the active step (medium).** Repro: M1 lesson 3 (the replication-fork card), 360 px.
   - The `.b-pan` scrollLeft stays at 0 for all 7 steps (scrollWidth 644, client width 300).
   - Steps 1 and 2 (Topoisomerase, Helicase) highlight enzymes that are off-screen.
   - Fix: on each step, scroll the pan to centre the active element.
2. **Hidden labels sit outside the SVG (low).** `vis.mjs` reports text outside the SVG on:
   rtk-cascade (drug and mutation labels), apoptosis ("venetoclax"), dna-helix (caption) and KM ("100%").
   These are probably off-state labels; check they never show clipped.
3. **Skill-tree edges (low, still not fixed).** Edges still run through nodes and labels at 1280 px:
   - F2's edges pass through the T0 circle.
   - Lines cross the "Glycolysis and fermentation" label.
   - D1 still fans out about 6 parallel strands (`r3-treeview-1280.png`).
   - Fix: route edges around nodes and bundle the D1 edges.
4. **T0 taster placement (low, UX).** "Cancer and drugs in 15 minutes" is locked behind F1. Make it playable on day 1, or say that it unlocks after F1.
5. **Long figure titles wrap into a narrow column on phones.** Example: the RTK title wraps to 4 lines beside Fit/Expand. Fix: put the buttons on their own row.
6. **Game feel: no change this round.** There is still no animated XP or goal fill, streak flame, or hearts/combo.

## To reach 10
1. Make the pan follow the active step (item 1).
2. Game-feel polish: animate the XP bar and goal ring, add a streak flame, and add a combo or hearts.
3. Clean up skill-tree edge routing, and make T0 playable on day 1.
4. Do a small layout pass: put figure titles on their own row on phones, and audit the clipped off-state labels.
