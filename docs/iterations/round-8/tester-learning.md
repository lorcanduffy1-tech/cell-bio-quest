# Round 8: learning tester report

**Method:** I reviewed every reworded distractor in `git diff 64d21be HEAD -- content/modules` (41 items in 28 files). I then re-measured cues across all 758 items with `/tmp/tester-learning/cue.py`.

## Scores
| Area | R7 | R8 | Why |
|---|---|---|---|
| Learning progression & coverage | 10 | **10** | Unchanged. |
| Explanations | 10 | **10** | Unchanged, and consistent with the new options. |
| Active recall & retention | 9.5 | **9.5** | The single-answer cue is fixed, but the same cue remains in select-all items (see below). |
| Accuracy | 10 | **10** | All correct options are unchanged, and every new distractor is clearly wrong. |
| **Overall learning value** | 10 | **10** | |

## Diff review
- No correct option, answer index or explanation changed.
- Some new distractors are better misconception traps than before (g2 sequon, d7 TMB, x4 GTP-bound G12D).
- Optional wording fix: c6 quiz 14, option 2, "cancer cells… shed their DNA". Shedding (ctDNA) is real, so this is confusing. Suggest "lose their nuclei".
- No new cue: hedge words appear in 9.6% of correct options and 5.3% of distractors.

## Measurements (all 758 items)
- Absolute words: in 16.7% of distractors and 2.8% of correct options.
- Single-answer items where every distractor is absolute and the correct option is not: **0** (was 40).
- Correct option is the uniquely longest: 25.6% of 669 single-answer items, about chance.

## Remaining cue (why recall stays at 9.5)
- **Lone absolute distractor:** 12 of 89 select-all items have one wrong option, and it is the only option with an absolute word. Examples: c4 lactate, d1 therapeutic index, p1, x4 adagrasib.
- **Answer-count pattern:** 73 of 89 select-all items have exactly one wrong option. A learner can learn to pick "all but one".
- **Fix:** soften the absolute word in those 12 items, and give some items two wrong options (or all options correct).
