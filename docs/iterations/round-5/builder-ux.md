# Round 5: UX builder

This round works through the open items in `round-4/tester-ux.md`, in priority order.

## Changes
1. **Step dots on phones (item 1).**
   - Changes are in `css/app.css` (steps) and `js/visuals.js`.
   - Dots now shrink to fit the row instead of overflowing it: `flex: 1 1 0`, `min-width: 0`.
   - At 600 px and below, dots are 32 px and labels wrap.
   - Steppers with 6 or more steps (class `many`) hide the per-dot labels on phones. The card heading still names the step.
   - Steppers with 6 or more steps use 28 px dots at 400 px and below.
   - Checked at 360 px with mobile emulation: all 31 steppers have no overflow. The 5-step CTCAE stepper shows Grade 5. The 10-step glycolysis stepper fits all 10 dots, and "10" no longer wraps.
2. **Skill tree legibility (item 3).**
   - Changes are in `js/app.js` (`treeGraph`) and CSS.
   - Edges are faint by default (opacity .2, or .4 for passed modules).
   - Hovering or focusing a node draws its prerequisite links solid and at full strength, and the links to what it opens dashed. The linked nodes get an outline ring.
   - The recommended ("NEXT") node's links are emphasised by default.
   - A one-line hint under the legend explains the solid/dashed convention.
   - Each tier is now a band that spans all of its rows: a dashed top border, alternating faint fill and a sticky "TIER n" chip. The chip stays visible when the tree is scrolled sideways.
   - Full titles are shown: nodes are 144 px wide and titles are no longer clamped. The longest titles take at most 4 lines.
   - Row height is 200 px, and edge routing clears the 4-line labels (`bottom` 118).
   - Checked at 1280 px and 360 px: no node or label boxes overlap.
3. **Clipped labels and pan centring (items 2 and 4).**
   - I wrote an automated audit (`/tmp/pw/r5vis.mjs`, `/tmp/pw/r5clip.mjs`). It renders every `flow` and `bespoke` visual, turns on every toggle and what-if, and flags any visible `<text>` outside its SVG box.
   - Before the fixes it found two problems:
     - dna-helix caption: wider than the viewBox. It is now split over two lines.
     - Kaplan–Meier "100%": clipped at the left edge. The left margin is wider (56 px; 46 px in compact mode).
   - After the fixes there are 0 hits at 360 px (mobile) and 1280 px, with toggles both off and on. Labels for rtk-cascade, apoptosis/venetoclax and the flow what-if states are all inside the box.
   - Phone pans now open centred on a `[data-pan-focus]` marker until the user scrolls themselves. This covers the dose-response EC50 dot (scrollLeft 0 → 127 at 360 px) and the enzyme-kinetics Km line.
4. **Summary flashcards (item 5).**
   - A "Hide answers" toggle turns the answers into "Tap to reveal" tiles.
   - Each tile reveals on click, Enter or Space, and has role=button and an aria-label.
   - "Show all answers" restores the list.
   - Print always shows the answers.

## Verification
- `node --test tests/`: pass.
- `node scripts/validate.mjs`: pass.
- `node scripts/build.mjs`: pass.
- Headless Chrome at 360 px and 1280 px across the tree, home, progress, summary and all visuals: 0 console errors, no sideways page scroll.
- Screenshots are in `/tmp/r5/`.
