# Round 8: UI and diagrams tester report

**Method:** headless Chrome at 360×740 (touch), 1024×768 and 1280×800. Scripts and shots: `/tmp/tester-ux/r8*.mjs`, `shots/r8/`. **Console errors: 0**; no sideways scroll.

| Area | R7 | R8 |
|---|---|---|
| Interactive diagrams | 10 | **10** |
| UI & visual design | 9.5 | **10** |
| Ease of use & accessibility | 10 | **10** |
| **Overall (as a study tool)** | 9.5 | **10** |

## Verified
- **Route steps folded (R7 item 1, fixed).**
  - Tree view shows "Show all 40 steps" (pharma) and "Show all 16 steps" (fast track), closed by default.
  - Opening it shows all chips ("Hide the N steps").
  - The route panel is compact: selector, "1 of 40 passed", next-step card, a clamped description and a More/Less button that sets `aria-expanded`.
- **Tree visible on load with a route on.** The tree starts at 600 px at 1024 and 1280, and at 565 px at 360. (was 746–1128 px). The first tier and the NEXT pill show above the fold.
- **Track filters hidden while a route is on (R7 item 3, fixed).**
- **Route curves:** 39 and 15. Tree fits at 1024 and 1280 with 0 nodes cut; it pans at 360 px.
- **List view:** 40 and 16 numbered items, one NEXT, and off-route modules folded.
- **Regression:** all pass at all three widths.
  - C1 lesson 1 predict-then-reveal: answer, feedback, then the table reveals.
  - Quiz feedback, review, glossary and summary all work.

## Minor (not blocking a 10)
1. **Long backward hops** (for example C7→G1) remain. They are faint.
2. **On desktop, only tier 0 is above the fold.** Optional: hide the intro and stat cards (about 300 px) while a route is on, as phones do.
