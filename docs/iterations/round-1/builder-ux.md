# Round 1 — UX builder notes

Scope: `site/`, `scripts/`, `tests/`, `README.md`, `docs/CONTENT_SPEC.md` (sections on predict and glossary).
I did not edit `content/`. Checks at the end of the round: `node --test tests/` passes (37 tests, including 9 new ones in `tests/ux.test.mjs`); `node scripts/validate.mjs` passes; `node scripts/build.mjs` builds 43 modules. When I finished, the content builder had not yet added a glossary, so the build reports 0 glossary terms.

## What changed

### 1. Glossary
- **Build.** `scripts/build.mjs` adds `content/glossary.json` to the bundle as `window.CBQ_CONTENT.glossary`. If the file is missing or broken, the build carries on with an empty glossary and prints a warning.
- **Matching.** Pure functions in `site/js/logic.js`: `buildGlossaryMatcher`, `glossarySegments`, `isCaseSensitiveTerm`, `glossaryIndex`. Rules:
  - Whole words only, with an optional plural "s"/"es".
  - Longest form wins.
  - Only the first occurrence of each entry is marked per card. A term and its aliases count as one entry.
  - Acronyms and symbols are case-sensitive: any capital after the first letter, or a term of 3 characters or fewer (PCNA, mTOR, Km, p53). So "pcna" or "5 km" never match.
- **Where terms are marked.** In lesson `text`, `keyfact` and `pharma` cards, each match becomes a dotted-underline `<button class="gterm">`. Terms are deliberately not marked in quiz or check questions, so definitions cannot give answers away.
- **Popover.** Shows the term, its aliases, the definition (safe Markdown), optional citation chips, "Taught in: <code · module title>" (links to the module) and "Open in glossary →".
- **Glossary page (`#/glossary`).** A–Z jump bar (sticky), search over term, aliases and definition (`?q=` stays in the URL), and cards with "Taught in" links. It appears in the nav. No `innerHTML` is used anywhere.

### 2. Predict-then-reveal
- A `visual` block can carry an optional `predict` question on the block itself. A `predict` placed inside `visual` is rejected by the validator.
- The card shows "🔮 Predict first" and the question. After either answer, the usual feedback and explanation appear. Then "👀 Now see it" reveals the visual with a wipe-in animation (none under reduced motion) and scrolls it into view.
- Continue is locked until the learner has predicted. Going Back to an answered predict card shows the visual directly.
- `scripts/validate.mjs` checks `predict` with the same rules as other questions, including `cite`.
- `docs/CONTENT_SPEC.md` documents `predict`, the glossary, and how the flow "What if" toggles read the edges.

### 3. Bugs and ease of use
- **PTEN diagram (Bug 3), fixed in the general flow layout:**
  - Source nodes such as PTEN or a drug are pulled down to sit just above their target, so the edge no longer runs behind PI3K.
  - Edges that still span more than one layer get narrow routing slots (Sugiyama dummies) and go through the gaps between nodes.
  - Edge labels are placed by checking for collisions against node boxes and other labels. An automated sweep over all 30 flow diagrams finds **0 label-on-node and 0 label-on-label overlaps**.
  - Several arrows into the same node now arrive at separate ports instead of one point.
- **Bug 1 (`null` above cards)** was already fixed. I found and fixed the same `append(null)` pattern in my own new code. My browser checks assert that no "null" text appears on the tree, glossary, more and progress pages, the C2 lesson, or any of the 162 visuals.
- **Bug 4 (sticky footer).** The footer is now a solid bar with a top border and shadow, so it reads as a bar sitting over content that continues below. Flow diagram controls now sit above the diagram.
- **Bug 5 (toasts over cards).** Toasts are held while a lesson, quiz or review card is on screen. They show when the lesson, quiz or review finishes, or when you leave the page.
- **Bug 6 (About hidden on mobile).** The mobile bottom nav is now Learn · Review · Search · Glossary · More. The new `#/more` page links Progress & settings, Glossary, Search, Sources and About.
- **"What next."** A card at the top of the tree shows either "Pick up where you left off" (lesson and card, ▶ Resume) or "Recommended next", with the reason ("Unlocked by F2, F3" or "3 of 4 lessons done") and a direct Start / Lesson N / Boss quiz button. The recommended node gets a **NEXT** tag, a glow ring and auto-scroll; list view shows a "Next" pill. Logic is `L.recommendNext`.
- **Resume.** The last lesson card is saved (`progress.last`). Reopening that lesson jumps to the saved card, and the footer says so.
- **Keyboard.** In lessons and quizzes, 1–9 picks an option and Enter checks or continues. Enter on a focused button keeps its native behaviour, so nothing fires twice. Option badges now show 1–4 instead of A–D to match the keys. A small key hint shows on non-touch, wide screens.
- **Lesson title on every card.** The eyebrow now links back to the module: "C2 · Oncogenes… · Lesson 3 of 4".
- **Retry.** A missed in-lesson quick check can be retried with reshuffled options (+1 XP if right on the retry). True/false checks are excluded.
- **Mobile.** Nav targets are at least 48 px and options at least 48 px tall. Checked at 360 px: no horizontal overflow on the tree, glossary or lesson pages.

### 4. More explanatory diagrams (flow)
- **▶ Walk through.** Visits nodes in pathway order (by layer, then left to right). Each step lights up the current node and the arrows already traversed, dims what comes later, and shows "Step k of n" with the node's detail. It auto-advances every 2.6 s (manual only under reduced motion), with ←/→ controls.
- **What if…** One toggle for each `drug` or `inhibitor` node that has an `inhibits` edge:
  - "💊 Add <drug>" sends its targets down.
  - "✂️ Remove <brake>" (for example PTEN, p16, geminin or BCL-2) sends its targets up.
  - The change follows the drawn arrows as a signed graph: activates, converts and leads keep the direction; inhibits flips it. Nodes are marked ▲ (green glow), ▼ (dimmed, dashed) or ± (mixed).
  - A sentence lists what goes up and down, with a fixed caveat: "Simplified: follows only the arrows drawn here — real cells have feedback and bypass routes."
  - Logic is in `L.flowEffects` and `L.flowToggleable`, with unit tests. Example: venetoclax → BCL-2 ▼ → BAX ▲ → apoptosis ▲.

### 5. Game feel
- **Sound effects**, off by default. Settings has a "Sound effects" option, and a 🔇/🔊 button sits in every lesson, quiz and review bar. Short WebAudio tones play for correct, wrong, lesson done and level up.
- A **"🔥 N in a row" answer-streak chip** in the player bar.
- A **floating "+2 XP"** on correct checks.
- **Feedback animations:** a pop when correct, a shake when wrong.
- A **level-up moment:** a badge, confetti and a tone. It uses `pointer-events: none` and disappears after about 2.5 s, so it never blocks clicks.

## Not done / could not do
- **Streak freeze.** Not built. It would change `updateStreak` semantics and the stored progress, so it needs a decision on how freezes are earned.
- **Hearts, typed-answer flashcards, mixed-module "weekly boss".** Not started. These are good next candidates.
- **Predict reveal is not a "what if" question at the end of every visual.** That needs authored `predict` items. No module had a `predict` block yet when I finished; I tested the feature by injecting one into C2's PTEN card in the browser.
- **Steps, cycle, compare, timeline and scale visuals** have no new interactions this round; flow was the priority. Comparison tables are still static.

## Notes for testers
- **Fastest way to try everything:** open `#/module/c2-oncogenes-tumour-suppressors/lesson/2`, card 4 (PTEN). Press ▶ Walk through, then "✂️ Remove PTEN". Also try S4 (venetoclax / BCL-2), S3 (palbociclib, p16, p21) and D2 (methotrexate, 5-FU, gemcitabine).
- **Glossary** terms appear only once `content/glossary.json` exists and the build is rerun. Until then the Glossary page says it is being written. Check the popover's "Taught in" link, and whether common words are over-underlined. If they are, that's a content fix: remove or narrow the term.
- **Toasts** that fire mid-lesson now appear when you finish or leave. This is intentional.
- **Re-check:** Bug 3 (`/tmp/review/shots/vis-flow.png` vs now), Bug 4 at 1280×900, Bug 5 (pass a quiz, then go straight to Review), Bug 6 at 360–390 px.
- **My throwaway browser scripts** are in `/tmp/ux/t1.mjs`–`t4.mjs`. They cover keyboard flow, resume, predict, all-flow overlap sweep, all-visual "null" sweep, glossary page, mobile nav, level-up, toast hold and sound toggle. All ran with no console errors.
