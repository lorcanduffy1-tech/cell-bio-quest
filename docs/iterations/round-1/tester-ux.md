# Round 1: UI & diagrams tester report

**Method:** I ran headless Chrome with the scripts in `/tmp/tester-ux/*.mjs` and saved screenshots to `/tmp/tester-ux/shots`. I covered:
- all pages at 1280 px and 360 px, in light and dark mode;
- all 162 visuals, checked automatically for overlap, clipping and text size;
- every state of every bespoke diagram;
- flow walk-through and what-if;
- full quizzes of all 6 types, on desktop and mobile;
- a keyboard-only lesson;
- review, and progress export/import.

The console showed no errors.

| Area | Score |
|---|---|
| Interactive diagrams | 7 |
| UI & visual design | 7 |
| Ease of use & accessibility | 7 |
| Game feel | 6.5 |
| **Overall** | **7** |

## Re-check of earlier items

| Item | Status |
|---|---|
| Bug 1 (`null` on cards) | **Fixed.** |
| Bug 3 (PTEN diagram) | **Fixed.** |
| Bug 4 (sticky footer over captions) | **Acceptable.** |
| Bug 5 (toasts over cards) | **Not fixed.** See U1. |
| Bug 6 (About missing on mobile) | **Fixed** via More. The mobile nav is at the *top*, though, not the bottom as the builder notes say. |

These also work well now: the glossary popover (keyboard and Esc), auto-scroll after a prediction is revealed, the 1–4 and Enter keys with a visible focus ring, "Recommended next", resume, quiz question resampling, export/import (including a bad file), and dark mode.

## Fixes needed to reach 10, in priority order

### UX builder

**U1. Toasts still cover content (high).**
- Pass the F1 quiz at 100%. Three achievement toasts land on the score ring and the progress bar (`pass-results.png`).
- Go Review → Start within 3 s. The toasts cover "0/9" and the card's module chip (`pass-review-card.png`). The same happens on mobile (`M-prog-m.png`).
- They also fire on page load, because `init` calls `checkAchievements`. On `#/tree` they cover the page title.
- Fix: show unlocked achievements inline on the results card, put toasts at the bottom, and never toast on load.

**U2. Diagram text is unreadable on phones (high).**
- At 360 px, 43 of 162 visuals render text at 5–8 px. That is every bespoke kind plus several flows: d8-0-3, g1-3-3, s3-1-3, d4-1-2 and c4-1-3.
- Full list: `/tmp/tester-ux/vis-m.txt`. Example screenshot: `flow-m-s3-1-3-view.png`.
- Fix: below 600 px, either use a stacked, narrower layout with a minimum of 11 px text, or add a "⤢ Expand" full-screen view with pan and zoom.

**U3. Walk-through and What-if conflict (high).**
- Repro: C2 lesson 3, card 4. Press ▶ Walk through, then "Remove PTEN".
- The ▲ nodes (PIP3, Growth) stay greyed out by the walk-through dimming (`flow-c2-2-3-whatif.png`). D2 methotrexate does the same (`flow-m-d2-2-3-whatif.png`).
- Fix: turning on a toggle should stop the walk-through. Draw ▼ as a red badge and border on a legible node, not as dimming, because dimming already means "not reached yet".

**U4. The feedback loop breaks What-if (high).**
- Repro: S2 lesson 2, card 4. "Remove PTEN" or "Remove TSC2" marks every node ± and shows no up/down sentence (`flow-s2-1-3-whatif.png`). The cause is the mTORC1→IRS1 feedback edge.
- Fix: skip edges marked `feedback: true` and mention the feedback in a separate line.
- The labels "IRS1 degradation (feedba…" and "PI3K (p110α…)" are also truncated.

**U5. Skill tree (medium).**
- Edges are drawn over node labels: "The cell…", "DNA replication", "Bioenergetics…" and "START" (`crop-prog-dk.png`). Route edges under a label background.
- Bundle the long dashed edges that converge on the D-track.
- Locked nodes show only 🔒, so 41 grey circles look identical (`crop-d-tree-a.png`). Show the module code (F2, M1…).
- Truncated labels ("Drugging the 'undruggable': KRA…") need wrapping or a tooltip.

**U6. Bespoke diagram defects (medium).**
- **Warburg:** "glucose → 2 pyruvate (net 2 ATP)" overflows the Glycolysis box (`z-warb.png`).
- **Checkpoint:** the cell outlines strike through the state captions (`z-chk.png`).
- **Antibody:** the N297 glycan glyphs and leader line sit on the "CH2" labels (`z-ab.png`), and there is about 120 px of empty space at the top.
- **Cycle visual:** labels overflow the circles. Examples: TCA "α-Ketoglutarate dehydrogenase" and C7 "3. Priming and activation". In C7 the "6." of "6. Recognition" is clipped.
- **Synthetic lethality:** the red ✕ makes "e.g. BRCA1/2 (HR repair)" unreadable. Grey the text out instead.
- **RTK cascade:**
  - It uses only 60% of the width.
  - Arrowheads are jammed into 10 px gaps.
  - Three stacked help texts repeat each other. Merge them.
- **Replication fork:** the dimmed enzymes overlap the strands, and their labels collide.
- **Timeline:** 3–4 events bunch into the left third..
- **Scale:** ticks are 0/3.1/6.2/9.3/12.4. Use round numbers.

**U7. Mobile player chrome (medium).**
- The app header and the player bar both show, which costs about 110 px.
- The footer hint "Resumed at card 4 — use ← Back…" wraps to 4–5 lines (`M-pr.png`). Make it a one-off toast or shorten it to "Resumed · card 4".
- On predict cards, the options start hidden behind the footer.

**U8. Order questions on mobile (medium).**
- Only about 100 px is left for the text, so each item runs 6–7 lines of centred text, and a 4-item question needs 3 screens (`M-quiz-m.png`).
- Fix: left-align the text, stack ▲/▼ vertically, and hide the drag handle on touch screens.

**U9. Lesson-complete screen (game feel).**
- A stray "+2 XP" floater and an empty footer strip are left below the card (`M-done.png`).
- The screen is static. Add a first-try accuracy summary, an XP bar filling to the next level, the daily-goal ring completing, and a streak flame.
- Consider hearts or a "perfect lesson" bonus.

**U10. Smaller items.**
- The brand wraps to "Cell Bio / Quest" at 1280 px.
- On mobile, the 5th stat card is orphaned on its own row.
- The search highlight splits words ("Kinase s").
- Move the mobile nav to a bottom tab bar.
- Hide the site nav inside the desktop player.
- The player footer floats mid-screen when content is short.
- A locked module's quiz opens directly by URL. Gate it.
- After a match question, colour each pair green or red.

### Content builder

**C1.** Tag feedback edges (S2 IRS1 and any others) with `feedback: true`, so U4 can be fixed.

**C2.** About 15 `predict` blocks reveal a static table or timeline, for example X0 RECIST. That reveal has little payoff. Move these predictions to interactive or graphical visuals.

**C3.** In C7, the cycle labels include "1.", "2."…, so the detail panel reads "1. 1. Antigen release". Remove the numbers from the labels.

**C4.** The TCA cycle lists only enzymes. Add the metabolites, or shorten the labels to fit and keep the full names in the detail panel.

**C5.** Glossary "Taught in" can point forward to a locked module. For example, *Ribosome* in F2 points to M3. Point it to the first module that teaches the term.

**C6.** F2 lesson 1 bolds "plasma membrane", "cytoplasm" and "DNA", but only "ribosomes" and "Prokaryotes" are tappable. Add glossary entries for bolded foundation terms.

**C7.** 49 `compare` tables and 12 timelines (38% of visuals) are still static. Turn the key ones, such as drug-class tables, into sort, filter or "pick the row for this patient" interactions. This needs UX work too.
