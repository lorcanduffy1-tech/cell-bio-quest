# Round 2: learning tester report

**Method:** I scanned all 43 module JSONs with scripts and ran headless Chrome (`/tmp/tester-learning/r2.mjs`, `km3.mjs`). I failed I1's boss quiz on purpose and retried it, and walked X0 lessons 3 and 4. I read S3, D7 and X5 in full; I had not read them before. There were no JS errors.

## Scores (calibrated to round 1)

| Area | R1 | R2 | Verdict |
|---|---|---|---|
| Learning progression & coverage | 8 | **8.5** | HR is now taught before use (X0 is a prerequisite of C3, C6 and C7), and cross-presentation is in. Still no early cancer taster, and the pharma-practice gaps remain. |
| Explanations | 8 | **8.5** | The KM and forest plots are excellent. Accuracy fixes landed. Author prose fell from about 145 mentions to about 19. The X-track is still dense and recency-heavy. |
| Active recall & retention | 7.5 | **8.5** | Typed recall, a 1-day first interval, a mixed interleaved quiz, retry gating and 18+ items per pool. The X-track still lags. |
| **Overall learning value** | 8 | **8.5** | A clear step up. The X-track and pharma coverage stand between this and a 9.5–10. |

## Round-1 items

| Item | Status |
|---|---|
| Quiz pools ≥ 20 | **Mostly fixed.** 38 modules have 18–20 items. **X2–X6 still have 9–10.** |
| Flashcards why/how | **Mostly fixed.** 135 of 413 card fronts now start with why or how (was 21). **X2, X3 and X4 have 0.** X4 still has "Sotorasib / Adagrasib / Daraxonrasib approval", X6 has "First tissue-agnostic FDA approval", D7 has "TMB-H cut-off" and "Drug approved for CRS", and C1 has "Enabling characteristics (2011)". |
| Trivia items | **Partly fixed.** Hurwitz, the "4,938,362" figure and the TMB cloze are gone from questions. Still open: the C3 TRACERx "almost always clonal" quiz; chronology "order these milestones" items in X3, X4, X5 and X6; S3 "PALOMA-2 median PFS 24.8 months"; X5 "INDIGO 27.7 vs 11.1". |
| De-attribution | **Mostly fixed.** About 19 mentions remain: C6 ×4 (Valastyan & Weinberg, Folkman, Carmeliet & Jain), C8 ×4, D6 ×5, C3 "Boland & Goel", C1 ×2, and X5 "Bertozzi's group". |
| HR before use | **Fixed.** X0 is a prerequisite of C3, C6 and C7. C6 has an "HR < 1" note, and a D7 quiz item explains HR 0.66. |
| I1 additions | **Partly fixed.** Cross-presentation is taught well, and the "hallmark" alias is gone. **Class switching and affinity maturation are still missing** from I1. Fc receptors/ADCC appear in D4 and G2 but not in I1. |
| F1 base pairing / M1 telomeres / ME2 PKM2 | **Fixed.** G–C = 3 and A–T = 2 H-bonds and purines are taught in F1. Telomeres are now "5–15 kb". PKM2 has a good "later mouse genetics complicated this" paragraph. |
| X0 p-value, ITT caveat | **Fixed.** Both are exemplary. |
| F1 Lipinski "≥ 2 violations" | **Not fixed.** |
| Taster module | **Not done.** C1 still needs S3, S4 and M5. |
| Pharma coverage | **Partly done.** Non-inferiority is in X0, biosimilars in D4, radioligands in X6, TNM in X5, and irAE/CRS management in D7. **Still absent:** pharmacovigilance, oncolytic viruses, Project Optimus/dose optimisation, BTK/FLT3/menin, NNT and absolute vs relative risk. DLT and therapeutic index are only in D1. |
| More predict items | **Partly done.** There are 48 predicts in total, now on bespoke, steps, compare and scale visuals, but most modules still have only one. |
| UX: retry gating | **Fixed.** On retry, only 4 of 12 questions repeated, and those were missed items (was 9 of 12). Fresh boss-quiz items are drawn before lesson checks. |
| UX: KM / forest plot | **Fixed, very well.** The KM plot has step curves, censor ticks, two arms, median lines, a number-at-risk table, toggles and a slider. The forest plot has CIs, a diamond, size-scaled squares and "favours" labels. |
| UX: typed recall, SRS 1 day | **Fixed.** `newCard` is due at today + 1, and an optional typed-answer box comes before the reveal. |
| UX: mixed boss | **Fixed.** Mixed review interleaves 12 questions from the modules you have passed. |
| UX: "Next unfinished" label | **Fixed.** |

## Sampled modules
- **S3 (cell cycle):** model content. It is mechanistic, with a good RB/CDK4/6 drug-failure check and why-questions. One quiz item ("CDK1 is required… interphase CDKs essential only for specialised cells, according to mouse…") is clumsy and needs rewording. The PALOMA-2 PFS number is trivia.
- **D7 (immunotherapy):** strong and accurate, with a good three-way comparison of CAR-T, bispecific engagers and checkpoint inhibitors, and good irAE/CRS coverage. The prose carries many exact dates (23 May 2017, 30 Aug 2017, 14 Jun 2024), and two cards are naming cards.
- **X5 (metabolic/glyco therapies):** accurate and honest about uncertainty (the asparaginase mechanism, CANTATA failure). But it has only 10 quiz items, a chronology item, and 2026 single-study details (E-602 n=21, CD43 screen) that are fragile for a learner. It is light on "why it matters" synthesis.

## Remaining fixes to reach 10

**Content (highest value first)**
1. **X2–X6:**
   - grow the quiz pools to 18+;
   - turn approval and name cards into why/how cards;
   - replace the four chronology items with "which enabled which / why did X fail" items;
   - add a module wrap-up "decision" case: you are on a program team, which modality fits this target?
2. **Pharma-role lesson pack:**
   - pharmacovigilance/safety signals and DLT → MTD → Project Optimus dose optimisation;
   - NNT and absolute vs relative risk in X0;
   - haem-onc targeted drugs (BTK, FLT3, menin, venetoclax in AML);
   - oncolytic viruses.
3. **"Cancer & drugs in 15 minutes" taster** unlocked after F1, so the learner sees the payoff early.
4. **I1:** add class switching and affinity maturation, plus Fc receptors/ADCC as a bridge to D4.
5. **Small fixes:**
   - add "two or more violations" to F1's Lipinski text;
   - remove the last ~19 author mentions (C6, C8, D6 first);
   - reword S3's CDK1 true/false item;
   - drop exact approval dates from D7 prose and cards.
6. **A second predict item in each module.** About 35 modules still have only one.

**UX**
1. Unlock the taster from the tree root, and show a "why this matters for your role" path view, such as a suggested pharma route through the tree.
2. Add a flashcard "confidence vs typed answer" self-check prompt, or a fuzzy-match hint, so typed recall gives feedback beyond a side-by-side.
