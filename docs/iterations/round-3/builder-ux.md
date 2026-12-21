# Round 3: UX builder notes

**Files changed:** `site/js/visuals.js`, `site/js/bespoke.js`, `site/js/bespoke2.js`, `site/js/bespoke3.js` and `site/css/app.css`. The round-3 CSS is appended at the end of the file.

**Checks:**
- `node --test tests/`: 45/45 pass.
- `validate.mjs`: OK.
- `build.mjs`: OK.
- The `/tmp/pw/smoke.mjs` run and every new headless script (360 and 1280 px, light and dark) logged no console errors.

## Done

### 1. Bespoke diagrams are legible at 360 px (tester item 1)

- **Readable pan.** Under 600 px, `figure()` in `visuals.js` wraps each bespoke diagram's main SVG in a `.b-pan` scroller. It measures the smallest label and sets the SVG's `min-width` so that label renders at 11.5 px or larger.
  - Edge shadows show that there is more to scroll.
  - A hint reads "↔ Swipe to explore · Fit shows it all".
  - A **Fit / Readable** toggle sits next to **Expand** and switches to the fit-to-width overview and back.
  - The layout re-applies on resize and after the full-screen Expand closes. The Expand view still works from pan mode.
- **Phone font floor.** Under 600 px the smallest label classes get bigger: `.xsmall` is 12.5, `.xxsmall` 11.5 and `.base-l` 11. This keeps the pan width at about 0.9× the viewBox.
- **Desktop font floor.** `.xsmall` is now 11.4, and `.xxsmall` and `.base-l` are 11.
- **Measured** with `/tmp/pw/r3m.mjs`, which computes each label's rendered size through `getScreenCTM`:
  - At 360 px, all 20 bespoke diagrams have a smallest label of at least 11.5 px. Before this change the range was 4.2–8.8 px.
  - At 1280 px, the smallest label is at least 11 px.
  - Text-on-text overlaps: 0 at both widths.
  - Page width at 360 px stays 360, so nothing makes the whole page scroll sideways.

### 2. Flow diagrams (tester item 2)

- **Measured text.** Node text and edge-label plates are now sized with canvas `measureText` instead of a character count.
- **Wider nodes.** In compact mode, nodes widen to fit the longest word (104–150 px). On desktop the range is 150–190 px.
- **Wrapping.** Wrapping now goes up to 6 lines instead of being cut at 4. This fixes the S2 "PI3K (p110α…)" truncation.
- **Label placement.** The placer now tries 49 candidate spots, nearest first, with a 3 px clearance. If none is free, it takes the spot with the least overlap.
- **Measured** with `/tmp/pw/r3flow.mjs` across all 32 flows in the content:
  - Label–label overlaps: 0 at 360 and at 1280 px.
  - Label–node overlaps: 0.
  - Text spilling out of a node: 0.
  - Before: c2-2-3, d5-0-3, m3-2-4, m5-3-2 and me1-3-3 had label–label overlaps, and 8 flows had node-text overflow.

### 3. RTK cascade and replication fork (tester items 3 and 4)

**RTK cascade**
- Rows are now 78 px apart instead of 70, so arrows have about 36 px of room instead of about 28.
- A bracket labelled "MAP kinase cascade" marks RAF → MEK → ERK and uses the empty left side.
- `max-height` is now 600, so labels are 11 px or larger on desktop.
- The help text went from 3 stacked lines to 2. The "Try: RAS mutation + EGFR inhibitor…" hint is now the info panel's default text, and the footnote is shortened.

**Replication fork**
- The geometry is rebuilt. New strands are drawn as true offsets, by arc length, inside the fork. The leading strand no longer crosses its template, and the Okazaki fragments no longer sit on theirs.
- Each enzyme now sits at its own spot along the strands, so the enzymes no longer overlap each other:
  - DNA pol at the leading 3′ end;
  - primase on the newest primer;
  - DNA pol on the lagging strand at the growing fragment;
  - ligase at the nick;
  - SSBs on both single strands near the fork.
- The strand labels moved inside the fork.
- In each step, dimmed enzymes fade only their shape. Their labels keep a halo and stay readable, and the active enzyme gets a shadow and a thicker outline.

### 4. Mobile player (tester item 6)

- The blank band above the progress bar is gone (0 px instead of about 50). It came from `.player-top { top: 50px }`, which made the bar stick 50 px down even though the app header is hidden in the player.
- On phones the player is at least `100dvh` tall, and the footer is pushed to the bottom (`margin-top: auto`) and stays sticky there. At 360×740 the footer now sits at 667–740 px; before, it floated at 503–576 px.

### 5. Other quick items

- **Kaplan–Meier help (tester item 5).** The separate "Hover or drag…" paragraph is removed. The drag hint is now part of the events line, and the "event-free" definition is part of the censoring note in the detail panel. The "Simulated illustrative data" wording appeared twice and now appears once.
- **Checkpoint receptor labels (tester item 8).** TCR, CD28, CTLA-4, PD-1, MHC, B7 and PD-L1 now sit inside the cells instead of on the ellipse outline.

## Not done

- Tester item 7: skill-tree edge bundling.
- Tester item 9: the items that were not re-verified (synthetic-lethality ✕, timeline bunching, cycle labels, search highlighting, match-pair colours).
- Game-feel extras: animating the XP bar and goal ring, a streak-flame animation, and hearts.
- A portrait relayout of the bespoke diagrams. They now pan at a readable size instead of being redrawn for narrow screens.
- No unit test covers the layout checks above. They live only in the headless scripts `/tmp/pw/r3m.mjs` (bespoke label size and overlap), `/tmp/pw/r3flow.mjs` (flow label collisions), `/tmp/pw/r3p.mjs` (mobile player) and `/tmp/pw/r3z.mjs` (Fit and Expand).
