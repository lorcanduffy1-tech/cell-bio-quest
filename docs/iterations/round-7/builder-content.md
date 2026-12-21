# Round 7: content builder (answer-length cue)

**Problem (from round-6 tester-learning):** in about two-thirds of MCQs the correct option was the longest, so a learner could guess by length.

## Scope
Every `mcq` and `multi` item in `content/modules/*.json`: quiz questions, lesson `question` checks and `predict` prompts. There are 758 items across 47 modules. A `multi` item counts as "correct is longest" if any correct option is longer than the longest distractor.

## Results

| Metric | Before | After |
|---|---|---|
| Correct option is the longest | 524 / 758 (**69.1%**) | 171 / 758 (**22.6%**) |
| Correct option >20% longer than the longest distractor | 479 | 22 |
| Correct option is the shortest | 2.6% | 5.5% |
| Modules where correct is longest in >45% of items | 37 (most were over 60%) | 3 (x3 50%, x5 56%, x6 50%) |

The new 22.6% is close to the chance level for four options (25%), and well under the ~35% target. Correct options are still rarely the shortest, which leaves only a weak residual cue.

## What changed
- About 630 questions were edited, mostly by making distractors as specific and plausible as the correct answer. Each new distractor adds a wrong mechanism or rationale and stays clearly wrong according to the module's own text, for example "…because BCL-2 speeds up apoptosis after DNA damage" or "…since a hazard ratio below 1 means more deaths in that arm".
- 50 correct options were trimmed to their essential claim. Each trim was checked by diffing against the originals, and no facts, numbers or qualifiers were dropped: for example "≥300 mg/day", "in safety, purity and potency", "of benefit and tolerability" and "discontinuations" were all kept or restored. Some examples:
  - "Because every retinal cell already has the first hit, so only one more somatic event is needed" → "Every retinal cell already carries the first hit, so one more somatic hit suffices"
  - "It resembles α-KG…" → "It mimics α-KG…"
- No answer indices, explanations, citations, question stems or other block types were changed. A scan for explanations that quote changed option text verbatim found only one generic match ("The leading strand"), and that explanation still reads correctly.
- One accidental overwrite of a correct option (c1 quiz 17) was caught by the diff check and restored to the original wording.

## Checks
- `node scripts/validate.mjs`: all modules pass, with no warnings or errors.
- `node scripts/build.mjs`: built 47 modules, 367 glossary terms and 2 routes.
- The audit scripts are in `/tmp/cbq-r7/` (outside the repo): `scan.mjs` finds length-flagged items, `permod.mjs` gives per-module rates, `diffc.mjs` diffs correct options against the originals, and the `p*.json` patch sets record every edit.

## Suggestions for next round
- The verifier agent could spot-check a sample of the new distractors, to confirm that none is accidentally defensible.
- To remove the remaining "correct is rarely shortest" cue, a few correct answers could be made the shortest option.
