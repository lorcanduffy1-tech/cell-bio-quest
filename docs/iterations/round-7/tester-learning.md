# Round 7: learning tester report

**Method:** I read `git diff cb124ee HEAD -- content/modules` and reviewed about 150 changed MCQ/predict/check items: every changed item in d2–d8, p1–p3, x0, x2, x3, x4, c2, c7 and c8 and samples from c3, m4, m5, s4 and x5. I also scanned all 758 items for residual cues.

## Scores

| Area | R6 | R7 | Why |
|---|---|---|---|
| Learning progression & coverage | 9.5 | **10** | The pharma route now includes m4 and then c8. Confirmed in `content/curriculum.json`. |
| Explanations | 10 | **10** | Unchanged and still consistent with the edited options. |
| Active recall & retention | 9.5 | **9.5** | The length cue is gone: the correct option is longest in 22.6% of items, close to chance. A smaller wording cue remains (see below). |
| Accuracy | 10 | **10** | I found no errors in ~150 items. |
| **Overall learning value** | 9.5 | **10** | Both round-6 blockers are fixed, and accuracy holds after a large rewrite. |

## Accuracy check (priority)
- **Correct options:** the trimmed correct options keep their meaning, numbers and qualifiers. Checked, for example: c2 q7 (53/54 at ≥300 mg/day), d7 q18 (DRR 16.3 vs 2.1%), c7 q5 (34% lower hazard, about 3.7 months), d4 q8 (the biosimilar definition) and x4 (daraxonrasib vs sotorasib).
- **New distractors:** all are clearly wrong, and none is arguably correct. Hardest cases: d8 "resistant cells grow faster without drug", x3 "proteasome saturated", m4 "DNMT3 takes over maintenance".
- **Problems requiring a fix:** none.
- **Optional wording fixes** (both were there before this round):
  - x3 quiz 13: "scaffolding functions an inhibitor merely blocks" reads as if inhibitors block scaffolding. Suggest "…scaffolding functions that an inhibitor leaves intact".
  - c8 l2 check: the stem also asks "what does that imply for the CSC model?", but no option answers that part. Trim the stem.

## Remaining cue (what keeps recall at 9.5)
- **Absolute wording:**
  - 20.3% of distractors contain "always/never/only/all/every/any/nothing", against 2.8% of correct options.
  - In 40 of 758 items, every distractor carries such a word and the correct option does not, so a learner can guess by elimination. Examples: c2 q10, c7 q10, d2 q10.
  - Fix: in those 40 items, soften one or two absolute words in the distractors, or give a few correct options a justified "only".
