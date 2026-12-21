# Round 7: UX builder

These changes respond to `round-6/tester-ux.md`. They touch `site/js/app.js`, `site/js/logic.js` and `site/css/app.css`, and add a new test file, `tests/round7.test.mjs`.

## 1. A large route no longer becomes a tangle (R6 item 1)
- **Route path.** With a route selected, the tree now draws the route itself: one curve from each step to the next, in order (`L.routePath`, which is pure and tested). The nodes keep their step numbers.
  - The next 4 hops are thick primary lines with arrowheads.
  - Later hops are faint dotted lines.
  - Hops already passed are faint green.
- **Prerequisite edges** fade to 7% opacity while a route is on.
- **Hover and focus** still work as before. Hovering or tabbing to a node draws its own prerequisite lines (solid) and the lines to what it opens (dashed) at full strength, and the route path fades to 12% so they stand out.
- **Key.** A small key ("Your next steps / Later on the route / Done") replaces the generic hint in route mode.

## 2. Route checklist in list view (the default on phones)
- **Ordered checklist.** List view with a route selected now shows the route as an ordered checklist instead of tiers. Each card shows its step number (✓ when passed), code and title, track and status, and the "Needs:" line.
  - The next module is highlighted with a NEXT pill.
  - The cards are joined by a thin connector.
- **Off-route modules.** The remaining modules sit in a folded "N modules not on this route" section.
- **No duplicate list.** In list view the route panel drops its own "All N modules in order" chip list, because the checklist replaces it.

## 3. Route panel on phones (R6 item 2)
Below 720 px, the route description is clamped to 2 lines. A "More"/"Less" button (with `aria-expanded` and `aria-controls`) expands it, and only appears when the text overflows.

## 4. 1024 px fit (R6 item 3)
The column floor is now 118 px (it was 146), with 76 px of side padding. At 1024 px the whole tree fits with no horizontal pan, and 1280 px is unchanged.

## Verification
- **Checks:** `node --test tests/` (57 pass), `validate` and `build` all pass.
- **Headless Chrome** at 360, 1024 and 1280 px, with each route (all, pharma, foundations-fast) in both tree and list view, plus hover and the More toggle:
  - 0 console errors
  - no sideways scroll
- **Scripts:** `/tmp/pw/r7ux.mjs`, `/tmp/pw/r7b.mjs`.
- **Screenshots:** `/tmp/r7ux/`.

## Known limits
- **Backward jumps.** A route that jumps back up the tree (for example step 22 C6 → step 23 I1) gives a long backward curve. It is drawn as a faint dotted "later" line unless it is one of the next 4 hops.
- **Lines behind labels.** Route curves pass behind node labels. The labels have a background, so the text stays readable.
