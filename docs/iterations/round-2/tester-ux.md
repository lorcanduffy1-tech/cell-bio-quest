# Round 2: UI & diagrams tester report

**Method:** I re-ran the round-1 scripts plus two new ones (`km2.mjs`, `bz.mjs`, `mob.mjs` in `/tmp/tester-ux`). The headless Chrome runs covered 1280 px and 360 px, in light and dark mode. Screenshots are in `/tmp/tester-ux/shots/r2-*.png` and `flow-*.png`. Round-1 screenshots are kept in `r1shots/`. The console showed no errors in any run.

| Area | R1 | R2 |
|---|---|---|
| Interactive diagrams | 7 | **8** |
| UI & visual design | 7 | **8** |
| Ease of use & accessibility | 7 | **8** |
| Game feel | 6.5 | **8** |
| **Overall** | 7 | **8** |

## Fixed (verified)

- **U1 Toasts:** achievements now show inline on the results card as chips. No overlap (`pass-results.png`).
- **U3 Walk-through vs What-if:** a toggle now stops the walk-through. ▲/▼ appear as badges on legible nodes, and the knocked-out node is marked with a dashed red ✕ (`flow-c2-2-3-whatif.png`).
- **U4 Feedback loop:** the S2 PTEN knockout now gives a clean ▲/▼ chain plus a separate line: "↺ Feedback loop not followed…" (`flow-s2-1-3-whatif.png`).
- **U5 Skill tree (mostly):** labels sit on a background plate, locked nodes show their codes (G2, ME3…), and the brand no longer wraps.
- **U6, partly fixed:**
  - Warburg text fits.
  - Checkpoint captions now sit below the cells.
  - Antibody glycan is clear of the CH2 labels, and the empty space at the top is gone.
- **U7 Mobile chrome:**
  - The app header is hidden in the player.
  - The footer reads "Resumed · card 4".
  - The mobile nav is a bottom tab bar.
- **U8 Order questions:** text is left-aligned, ▲/▼ are stacked, and all 4 items fit on one screen (`r2-m-order.png`).
- **U9 Lesson complete:** the screen now shows "Perfect lesson!", first-try accuracy, the XP-to-level bar, the daily-goal ring, the streak and a Next-lesson CTA (`r2-m-done.png`). The stray floater is gone.
- **U10 Locked quiz by URL:** now redirects to the module overview, marked "Locked".
- **New Kaplan–Meier diagram (X0 L3):** excellent.
  - The HR slider recomputes the curves, the medians and the number-at-risk table.
  - The median-line and censor-tick toggles work.
  - The detail panel explains the HR.
  - It works on mobile and in dark mode.
- **New forest plot (X0 L4):** clear.
  - Every row is a button with a detail panel that interprets the CI and gives the subgroup caveat.
  - It has a log axis and a dashed line at HR = 1.
  - It reads well at 360 px in dark mode.
- **Expand button:** opens full screen with −/%/+/Fit/✕ controls. Esc closes it and focus returns to the button.

## Still open (with repro)

1. **Bespoke diagrams are still tiny inline on phones (high).**
   - At 360 px, all 32 bespoke instances render text at 5–8 px.
   - Examples: s4-1-3 apoptosis "e.g. FasL" at 5 px; x3-1-2 PROTAC "Ub" at 5 px; rtk-cascade; n-glycan; car-t; adc. Full list in `/tmp/tester-ux/vis-m.txt`.
   - Flows are now fine: 0 tiny.
   - Expand mitigates this, but at "Fit" it is still small, and users must discover it.
   - Fix: give bespoke diagrams a portrait layout under 600 px with text ≥ 11 px, or auto-open at a readable zoom.
2. **Flow edge-label overlaps (medium):** 6 flows. Repro at 360 px: c2-2-3 "phosphorylates lipid" overlaps "dephosphorylates"; also c5-3-2, d5-0-3, m3-2-4, m5-3-2 and me1-3-3. The S2 label "PI3K (p110α…)" is still truncated.
3. **RTK cascade (medium):**
   - Repro: C2 lesson 1, card 6.
   - It still uses about 50% of the width.
   - Arrowheads are jammed into roughly 10 px gaps.
   - Three help texts are still stacked: state caption, "Tap a component", and the note.
4. **Replication fork (medium):** repro at M1 lesson 3, card 5, step 1. The dimmed enzymes (DNA pol, Primase, Ligase) still sit on the strands, and the labels are hard to read.
5. **Kaplan–Meier redundancy (low):** the detail panel, the "Hover or drag…" text and the "Illustrative simulated curves…" text say overlapping things. Merge them into one help line. At 360 px the axis text is about 9 px.
6. **Mobile player layout (low):**
   - About 55 px of blank band sits above the progress bar.
   - On short cards the footer floats mid-screen with empty space below it (`r2-m-player.png`).
   - Pin the footer to the bottom.
7. **Skill-tree edge bundling (low):** about 6 yellow edges fan out from D1 to X0 and the D-track as parallel strands. Some edges still graze the star rows.
8. **Checkpoint (low):** receptor labels (TCR, CD28, CTLA-4, MHC, B7) sit on the ellipse outline.
9. **Not re-verified:** synthetic-lethality ✕ legibility, timeline bunching, scale ticks, cycle label overflow (C7/TCA), search highlight splitting words, and match-pair colouring.

## Prioritised fixes to reach 10

**UX**
1. Readable bespoke diagrams at 360 px (item 1). This is the biggest remaining gap for diagrams and accessibility.
2. A collision pass on flow edge labels (item 2), plus the RTK and fork layout cleanup (items 3–4).
3. Pin the mobile player footer and remove the top band (item 6).
4. One help line per diagram, applied site-wide (items 3 and 5).
5. Game feel to reach 10:
   - Animate the XP bar and goal ring filling on the completion screen.
   - Show a streak flame animation.
   - Consider hearts, or a combo multiplier in lessons.

**Content**
- **C2/C7:** many `compare`/`timeline` visuals are still static. The KM and forest-plot diagrams show the payoff of making them interactive, so convert the key drug-class tables next.
- **F1 lesson 1:** has only one question ("1 of 1 right first time"). Add 2–3 so the "Perfect lesson" moment means something.
- **C3/C4:** check the C7 cycle numbering and the TCA labels (not re-verified this round).
