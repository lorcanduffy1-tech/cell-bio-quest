# Round 6: UI and diagrams tester report

**Method:** headless Chrome at 360, 1024 and 1280 px (`/tmp/tester-ux/r6.mjs`, `r6b.mjs`, `/tmp/pw/r6pan.mjs`). Screenshots: `/tmp/tester-ux/shots/r6/`. **Console errors: 0.** No sideways scroll.

| Area | R5 | R6 |
|---|---|---|
| Interactive diagrams | 9.5 | **9.5** |
| UI & visual design | 9 | **9.5** |
| Ease of use & accessibility | 9.5 | **9.5** |
| **Overall (as a study tool)** | 9.5 | **9.5** |

## Fixed (verified)
- **Desktop tree fits (R5 item 1).**
  - 1280 px: 1246/1246, no node cut off, balanced layout. 1024 and 360 px pan and open centred.
- **RTK pan (R5 item 2).**
  - MEK and EGFR toggles pan to the drug badge (0 → 178); oncogenic RAS pans back. The caption sits outside the pan and is readable.
- **Flashcard ARIA (R5 item 3).**
  - Revealed tiles drop role and aria-label (tabindex -1), and Space does nothing on them. The toggle resets all 9. Cite buttons in hidden tiles are `visibility:hidden`.
- **Route selector.**
  - Labelled select; persists across reload and list view. "Next on this route" works and the generic card is hidden. Steps 1–38 numbered; folded list on phones.
- **Regression:** lesson, quiz, review, glossary and summary all render at all three widths with no overflow.

## Open
1. **A large route turns the tree into a tangle (medium, new).**
   - Repro: 1280 px, select "Pharma career route" (38 of 47 modules).
   - All route edges are solid primary, so tiers 2–5 become a mesh of crossing lines (`route-1280.png`). This undoes R5's faint-until-hover clarity.
   - Fix: draw only step→step links, or keep edges faint with hover highlighting.
2. **The route panel is long on phones (low).**
   - The ~90-word description sits above the tree at 360 px. Fix: clamp it to 2 lines with "More".
3. **At 1024 px, 8 nodes start off-screen (low).** It pans, but a smaller `colW` floor would let it fit.

## To reach 10
Item 1 is the only blocker for UI and diagrams. Items 2 and 3 are polish.
