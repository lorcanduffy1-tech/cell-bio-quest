# Round 4: UI and diagrams tester report

**Method:** headless Chrome at 360 px and 1280 px, with all 44 modules' visuals run through `vis.mjs` (both widths). I also wrote `r4.mjs` (home, tree, notes, summary, print/PDF, progress) and `r4b.mjs` (fork pan, CTCAE stepper). All are in `/tmp/tester-ux`. Screenshots are in `shots/r4/`, `shots/vis/` and `shots/vism/`. **Console errors: 0**, and no page scrolls sideways at either width.

This round is judged as a study tool. Game feel is no longer scored.

| Area | R3 | R4 |
|---|---|---|
| Interactive diagrams | 9 | **9** |
| UI & visual design | 8.5 | **9** |
| Ease of use & accessibility | 9 | **9** |
| **Overall (as a study tool)** | 8.5 | **9** |

## Fixed (verified)
- **Fork pan follows the active step (R3 item 1).**
  - At 360 px, scrollLeft runs 344 → 263 → 238 → 203 → 208 → 97 → 0 across the 7 steps.
  - Topoisomerase is centred on step 1 (`r4/fork-s1.png`).
- **Tree edges (R3 item 3).** Edges are routed at right angles, and none pass through a node or label at 1280 px. D1 is now one trunk.
- **T0 (R3 item 4).** T0 sits beside F1 in tier 0 and is labelled "Optional taster · Ready to start".
- **Figure titles on phones (R3 item 5).** Titles now take their own row.
- **Study mode is the default.**
  - The header and home page show no XP, streak or level. They show modules passed, lessons read and review due.
  - "Module quiz" wording is used throughout.
  - The Progress page mentions XP only in the opt-in setting label. The page is calm and clear.
- **Lesson notes.**
  - The "✎ My notes" toggle opens a textarea that autosaves, shows a "Saved" cue and has an aria-label ("Lesson notes").
  - A dot on the toggle shows when a lesson has notes.
  - Notes are saved in `progress.notes`.
- **Module summary page.** This is an excellent revision sheet: objectives, key facts and drug connections with citations, my notes, a flashcard table and the numbered sources with DOI/PMID.
  - Print/PDF output is a clean 4 pages for F1.
  - No sideways scroll at 360 px.
- **Visuals in p1–p3** (12 visuals across steps, compare, flow, dose-response and apoptosis). All render at both widths with no tiny or overlapping labels.
  - The BCR/BTK/ibrutinib flow and the dose-response sliders are good.

## Open, with repro
1. **CTCAE stepper is cut off on phones (medium, new).**
   - Repro: P1, lesson 2, "CTCAE grades" card at 360 px.
   - `.steps-dots` has a scroll width of 366 px in a 302 px box, so the "Grade 5: death" dot sits off-screen at x = 325–395.
   - On step 5 the card reads "STEP 5 OF 5" but only dots 1–4 are visible (`r4/ctcae-s5.png`).
   - Fix: scroll the active dot into view, or wrap or shrink the dots when there are 5 or more steps. Check every `steps` visual that has 5 or more steps.
2. **Clipped off-state labels (low, carried from R3 item 2, not audited).**
   - Labels that sit outside the SVG:
     - rtk-cascade: drug and mutation labels;
     - apoptosis: "venetoclax", which is now in P3 too;
     - dna-helix caption at 360 px;
     - KM chart: "100%".
   - Confirm these never show while clipped, or move them inside the viewBox.
3. **The tree reads as a dense "circuit board" (low to medium).**
   - At 1280 px the full tree has about 30 parallel lanes, so a module's prerequisites are hard to trace by eye unless you hover.
   - Tier labels sit above sub-rows inconsistently. For example, "TIER 1" appears below F2–F4.
   - Some titles are cut off with an ellipsis ("Drug safety: toxicity grading and…", "Immunotherapy: checkpoint inhibitors and c…").
   - Fix ideas:
     - by default, dim all edges except those of the hovered, focused or "Next" node;
     - align tier labels with their rows;
     - show the full title in a tooltip or let it wrap to 3 lines.
4. **Dose-response pan on phones (low).** The pan opens scrolled to the left, so the EC50 point and its label sit at the right edge and are cut off. Centre the pan on the marker when it loads, as the fork now does.
5. **Summary flashcards (polish).** The text says "Cover the right-hand side", but there is no "hide answers" toggle. A one-click toggle would make the sheet a self-test.

## To reach 10
1. Fix the overflow of stepper dots with 5 or more steps on phones (item 1).
2. Make the tree easier to read: show only the focused node's edges, align tier labels and show full titles (item 3).
3. Audit the clipped off-state labels, and centre interactive charts on their marker when loaded on phones (items 2 and 4).
4. Add a "hide answers" toggle to the summary flashcards.
