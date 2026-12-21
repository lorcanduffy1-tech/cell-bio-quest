# Round 5: learning tester report

**Method:** I re-checked every round-4 item against content/ JSON. I spot-checked 9 of the new predict items (c1, d5, f2, me3, s2, x4, g2, t0, m4) for correctness, and ran scripts over every predict and check item to see where the correct answer sits. I also looked at how site/js/app.js renders predict and check items.

## Scores

| Area | R4 | R5 | Why |
|---|---|---|---|
| Learning progression & coverage | 9.5 | **9.5** | Coverage is unchanged. Oncolytic viruses and a visible pharma route are still missing. The Fc bridge is in. |
| Explanations | 9 | **9.5** | The I1 "Fc bridge to drugs" block, the X3 E3 why-card and the p3 status paragraph are clear and properly scoped. |
| Active recall & retention | 9 | **9** | Every module now has at least 2 predict items, and the trivia items became mechanism items. But there is an answer-position bias (see below). |
| Accuracy | 9.5 | **10** | The menin status is now correct and cited to the FDA. All 9 predict items I checked are correct. |
| **Overall learning value** | 9.5 | **9.5** | Close to 10. One recall flaw and two coverage gaps remain. |

## Fixed
- **Menin status (p3):**
  - The status paragraph and keyfact now say: revumenib approved Nov 2024 for KMT2A-rearranged leukaemia; revumenib extended Oct 2025 to R/R NPM1-mutated AML; ziftomenib approved Nov 13 2025 for adults with R/R NPM1-mutated AML.
  - Both FDA pages are cited.
  - The n=57 / 104-patient wording matches the abstract. I accept "interim" being left out.
- **Dose-modified items:** p1 and p2 are now why-items.
- **Trivia items:** s3 PALOMA-2 and CDK1 and the t0 GLOBOCAN item are now mechanism items. Keeping the c3 and d3 items is reasonable.
- **X3 card:** now a why-card.
- **I1 Fc/ADCC bridge:** added, with de Taeye 2019 as the source.
- **Predict items:** the 33 modules that had only one now have 2. The ones I checked are good reasoning items:
  - PTCH1 loss → SMO inhibitor still works;
  - G12D → sotorasib can't bind;
  - Lec1 + Endo H;
  - uncoupler → ATP synthesis falls;
  - premenopausal AI needs ovarian suppression.

## Open
1. **Answer-position bias (main blocker for recall).**
   - Of the 102 numeric-answer predict MCQs, 79 have the answer at index 1 (B). Across the 92 quick checks, 60 do.
   - Predict items, and quick checks on their first attempt, are shown unshuffled: `renderQuestion(b.predict)` and `mount(b.question)` in app.js. Only retries and quizzes go through `L.permuteOptions`.
   - A learner can spot the "B" pattern, which undermines committing to a prediction.
   - Fix: call `permuteOptions` on first mount for both. Simplest is a stable per-item seed, so a reload shows the same order.
2. **Oncolytic viruses:** still absent. A short T-VEC lesson or block in i-track or d-track would close the gap.
3. **Suggested pharma route:** "x0 → p1 → p2 → p3" is still not shown anywhere in the UI.
4. **Nit:** the p3 summary still says "lymphoma" with no lymphoma-specific content. Add one cited line (e.g. BTK inhibitors in mantle-cell lymphoma) or drop the word.

## Needed for 10
Fix item 1 (shuffle options on first display), and add the oncolytic-virus block and the pharma-route hint. Item 4 is optional polish.
