# Round 5: UI and diagrams tester report

**Method:** headless Chrome at 360 px and 1280 px. `vis.mjs` re-ran all 179 visuals at both widths. New scripts are in `/tmp/tester-ux`: `r5.mjs`, `r5s.mjs`, `r5t.mjs` and `r5v.mjs`. Screenshots are in `shots/r5/`. **Console errors: 0.** No page scrolls sideways.

| Area | R4 | R5 |
|---|---|---|
| Interactive diagrams | 9 | **9.5** |
| UI & visual design | 9 | **9** |
| Ease of use & accessibility | 9 | **9.5** |
| **Overall (as a study tool)** | 9 | **9.5** |

## Fixed (verified)
- **CTCAE stepper on phones (R4 item 1).**
  - `.steps-dots` now measures 302/302: all 5 dots fit between x 29 and 331.
  - Grade 5 is visible on step 5 (`ctcae-s5-360.png`).
  - No visual's stage overflows at 360 px.
- **Tree readability (R4 item 3).**
  - Edges are faint until you hover a module. Hovering M3 draws its prerequisites solid and what it opens dashed, and rings the linked modules (`hover-1280.png`). This is a real improvement.
  - The tier bands and chips line up with their rows.
  - No titles are cut off with "…", and no nodes overlap (145 boxes checked).
- **Clipped labels (R4 item 2).**
  - The dna-helix caption and the KM "100%" label no longer clip.
  - With every toggle switched on in rtk-cascade and apoptosis, no visible `<text>` sits outside its SVG.
  - My old audit's flags were hidden off-state labels: it checked opacity on the `<text>` element only, not on its parent group.
- **Dose-response pan (R4 item 4).** The pan now opens at scrollLeft 127, with the EC50 dot at x 175–184 in a 29–331 viewport, so the dot is centred.
- **Summary flashcards (R4 item 5).**
  - "Hide answers" turns 9 answers into tiles: `role=button`, `aria-label` "Answer hidden. Activate to reveal."
  - Click, Enter and Space each reveal one answer. Space does not scroll the page.
  - "Show all answers" works, and print mode shows no hidden tiles.

## Open, with repro
1. **The tree is cut off on the right on desktop (medium, new).**
   - Repro: `#/tree` at 1280 or 1440 px. `.tree-scroll` is 1320/1246 px wide, so the right-hand column (D1, X0, P1, P2, D7) is cut in half on load (`tree-1280.png`).
   - The left part of tiers 0–3 is mostly empty, so the layout looks off-centre.
   - Fix: make the columns narrower or reduce the gaps so the tree fits in 1246 px. Alternatively, pack the columns to the left or centre the scroll on load.
2. **The RTK pan does not follow toggled labels on phones (low).**
   - Repro: S1 lesson 2, card 5, at 360 px. Turn on "EGFR kinase inhibitor" or "MEK inhibitor".
   - The new labels sit off-screen to the right, and "oncogenic mutation" is cut at the left edge. The status caption ("Pathway blocked downstream at M…") is also cut off.
   - Fix: when a toggle changes, scroll the pan to the label it adds, or show the caption outside the pan.
3. **Nested interactive elements (polish).** A revealed `dd[role=button]` still contains citation `<button>`s. Remove the role and the tabindex once the answer is revealed.

## To reach 10
1. Fit or centre the desktop tree so no column is cut off (item 1). This is the main thing between UI and a 10.
2. Make the pan follow what-if/toggle changes in bespoke visuals on phones (item 2).
3. Clean up the role and tabindex on revealed flashcards (item 3).
