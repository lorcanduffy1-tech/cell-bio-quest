# Round 6: UX builder report

All checks pass: `node --test tests/` (54 pass, 0 fail), `node scripts/validate.mjs` (including "✓ curriculum.json routes (2)"), and `node scripts/build.mjs` ("47 modules, 367 glossary terms, 2 routes").

I tested in headless Chrome at 360, 1024, 1280 and 1440 px. There were **0 console errors**. The scripts are `/tmp/pw/r6tree.mjs`, `/tmp/pw/r6pan.mjs` and `/tmp/pw/r6fc.mjs`, and the screenshots are in `/tmp/r6/`.

## 1. The desktop tree fits its container (R5 UX item 1)
- `treeGraph(route, avail)` now measures the holder's width.
  - When the widest row (8 columns) does not fit, `padX` drops to 84 and `colW` narrows. The floor is 146 px, which keeps routing channels between the nodes.
  - Node and title width follow `--nw = colW − 6`.
- The tree re-fits once it is attached to the page, and again on window resize (debounced, and the listener is removed once the tree page has gone).
- Results:
  - **1280 and 1440 px:** `scrollWidth 1246 = clientWidth 1246`. The tree has no horizontal scroll and every column is fully visible.
  - **1024 and 360 px:** the tree still pans, and opens centred on the recommended module (1024 px: 1190 vs 990).

## 2. Diagram pans follow the controls on phones (R5 UX item 2, generalised)
- In `visuals.js` `setupReadable`, the figure listens in the capture phase for click, input and change events while in pan mode, except for the Fit and Expand buttons.
  - Before the change, it snapshots which SVG `<text>` elements are visible, using effective opacity up the tree.
  - 450 ms later it scrolls the pan, smoothly unless reduced motion is on, to the newly visible labels. If no label appeared, it scrolls to labels whose text changed. This only happens when those labels are off-screen.
- RTK test at 360 px:
  - Turning on "MEK inhibitor" or "EGFR inhibitor" pans to the drug badge (scrollLeft 0 → 178).
  - Turning on "Oncogenic RAS" pans back to the mutation badge, which is now fully visible.
- On the RTK diagram, the outcome caption is now also an HTML line, `.b-outcome` with `aria-live="polite"`:
  - It is visible below the pan in pan mode, and the in-SVG copy is hidden there.
  - It is screen-reader-only on desktop.
- The "oncogenic mutation" badge moved from x+3 to x+4. It no longer touches the RAS box.

## 3. Flashcard ARIA (R5 UX item 3)
- Revealing a hidden answer is now one-way per tile. Once revealed, the tile loses `role`, `aria-label` and `tabindex=0` (it becomes `-1` and keeps focus), so the citation buttons are no longer nested inside a button.
- Enter and Space only act on the tile itself while it still has role=button.
- "Show all answers" / "Hide answers" resets every tile.
- Verified at 360 and 1280 px.

## 4. Learning routes
- **logic.js** has three new functions:
  - `routesOf` sanitises the routes and tolerates their absence.
  - `routeProblems` finds unknown ids, duplicate modules or routes, a missing name or modules, and prerequisites placed later than the module that needs them.
  - `routeNext` returns the first unpassed module, its state, and any missing prerequisites that sit outside the route.
- **build.mjs** passes `curriculum.routes` through. It sets `[]` when routes are absent, drops unknown ids with a warning, and the summary line now counts routes.
- **validate.mjs** runs `routeProblems` when validating everything.
- **Tree page:** a "Learning route" panel with a `<select>` offering "All modules" plus each route. The choice is saved in `localStorage` as `cbq.route`.
  - **When a route is selected, the panel shows:**
    - how many of the route's modules are passed;
    - a **"Next on this route"** card with its step number and an Open button, plus "Needs first (outside this route)" links when they apply;
    - the description;
    - numbered step chips (✓ for passed, the current step highlighted). They are folded into a `<details>` on phones when the route has more than 12 steps.
  - **Tree view:** route nodes get numbered badges, and the route's "NEXT" pill replaces the global one. Other nodes are dimmed (opacity .22), and edges between route modules are drawn solid in the primary colour. The aria-label reads "Step n of N on <route>."
  - **List view:** route cards get the same badges, and other cards are dimmed.
  - The generic "Recommended next" card is hidden while a route is selected, so the page does not suggest two different next modules. "Pick up where you left off" still shows.
- Checked with the content builder's real routes: pharma (38 modules) and foundations-fast (16). Both validate.

## 5. Other items
- **Predict and quick-check options:** these now get a stable per-item shuffle the first time they are shown (`stableOrder`, seeded from `questionKey`). The B-answer cue from the learning report is gone: across 191 MCQs the answer positions are now A/B/C/D = 46/59/47/39. Reloading shows the same order, and retries still reshuffle.
- **Meta description:** "game-style course" → "study tool".
- **New tests:** `tests/round6.test.mjs` (7 tests: routes, stable permutation, flashcard role removal).

## Still open
- **Below about 1190 px of container width the tree still pans.** That covers 1024 px and phones, where list view is the default.
