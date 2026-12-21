# Round 1: learning tester report

**Method:** headless Chrome (`/tmp/tester-learning/`): I1 L1/L3 and X0 L3/L4 answered wrongly on purpose, glossary popover/page, I1 boss quiz + retry. Read I1, X0, F1, ME2, C3, D3, X3 in full; scripted scans of all 43 modules. No JS errors.

## Scores

| Area | R0 | R1 | Verdict |
|---|---|---|---|
| Learning progression & coverage | 7 | **8** | I1 + X0 close the biggest gaps; X1 moved. Missing: early cancer taste, pharma-practice and haem-onc topics. |
| Explanations | 7 | **8** | I1/X0 are model prose; glossary popover excellent. Older modules still read like literature reviews. |
| Active recall & retention | 7 | **7.5** | Predict-first and check retry help. Thin quiz pool, term→definition flashcards, no typed recall/interleaving. |
| **Overall learning value** | 7 | **8** | |

## Round-0 items re-checked

| # | Item | Status |
|---|---|---|
| 1 | `null` on cards; title on every card | **Fixed.** The eyebrow on every card reads "I1 · … · Lesson 1 of 4". |
| 2 | Quiz gameable | **Partly fixed.** The pool is now quiz + lesson checks (about 14), with 10–12 drawn. My retry repeated **9 of 12** I1 questions, seconds after the results page showed every answer. |
| 3 | Immune foundation | **Fixed, well.** I1 is accurate and applied (MHC-loss → NK vs CD8 recurs nicely). Gaps listed below. |
| 4 | Trial statistics | **Fixed for the D track.** X0 is excellent. But C7 (ipilimumab "HR 0.66, how should you read this?"), C6 (bevacizumab HR) and C3 (TRACERx HR 4.9) use HRs without X0 upstream. |
| 5 | Glossary | **Fixed.** 332 terms, a clean popover, and a "Taught in" link. One mislink: alias "hallmark" turns I1's "its hallmark is memory" into a link to *Hallmarks of cancer*. |
| 6 | Trivia | **Partly fixed.** See the content items below. |
| 7 | Author–year prose | **Partly fixed.** About **145** author mentions remain in learner text: D8 22, D6 11, C6 8, D4 8, C8 7, D3 7. |
| 8 | Predict-then-reveal | **Done** (one per module) and works well. Visuals beyond flow diagrams are still static. |
| 9 | Early taste of cancer | **Not done.** C1 still needs 9 modules. |
| 10 | Pharma coverage gaps | **Not done.** Absent course-wide: TNM, oncolytic viruses, pharmacovigilance, HTA, non-inferiority, Project Optimus, BTK/FLT3 inhibitors. |
| 11 | Game motivation | **Mostly done** (streak chip, check retry, next-module card). No hearts and no mixed boss. |
| 12 | SM-2 / typed recall | **Not done.** `newCard()` is still due today. No typed answers. |

## Accuracy notes
- **M1:** "TTAGGG, repeated 100–1000 times" is still present. Human telomeres are about 5–15 kb (roughly 1,000–2,500 repeats).
- **F1:** the quiz still tests G–C = 3 H-bonds, and a flashcard tests purines vs pyrimidines, but no F1 lesson teaches either.
- **ME2:** PKM2 is presented as settled ("tumour cells express PKM2"; the PKM1 swap reduced tumours). Later work (e.g. Israelsen 2013) found PKM2 dispensable, and its loss can even accelerate tumours. Add one "debated" sentence.
- **I1 / C7:** cross-presentation is taught nowhere. I1's rule "MHC I = peptides from inside the cell" makes C7's cancer-immunity cycle (dendritic cells priming CD8 T cells against tumour antigen) look contradictory.
- **X0:**
  - The glossary defines a p-value only as "the probability-based test of a pre-specified null…". Give the real definition: the probability of data at least this extreme if the null hypothesis is true.
  - "ITT is generally conservative" needs the caveat "in superiority trials, not non-inferiority trials".
- **F1:** the Lipinski rule should note that poor absorption is flagged mainly when **two or more** criteria are violated.
- **X3/X4:** the 2026 approvals (vepdegestrant 1 May; daraxonrasib 26 Aug, "Rasonque") are beyond my knowledge. They are cited to FDA and NEJM pages; fact-checker to confirm.

## Fixes needed to reach 10 (prioritised)

### Content builder
1. **Quiz pools of at least 20 per module** (all 43 modules currently have 9–12 quiz items). Start with F1–F4, I1, X0, D1.
2. **Flashcards: convert date and term cards into why/how/what-if cards.** Only **21 of 408** ask why or how. About 25 are date or naming trivia, including:
   - D3 "Imatinib FDA approval date"
   - D7 "2018 Nobel Prize" and "First FDA CAR-T"
   - X4 "Sotorasib/Adagrasib/Daraxonrasib approval"
   - S4 "Who coined 'apoptosis' and when?"
   - F3 "Who solved the double helix (1953)?"
   - C1 "Six core hallmarks (2011)"
3. **Remaining trivia questions:**
   - C6 cloze "Hurwitz 2004… increased median OS from 15.6 to ___ months"
   - C3 check cloze "KEYNOTE-158 TMB-high ≥ ___"
   - C3 quiz "In TRACERx, which drivers were almost always clonal?"
   - C3 lesson text giving "4,938,362 mutations from 7,042 cancers" and "84,729,690"
   - D3, X3 and C2 "order these milestones" items: test causal order, not chronology
4. **Finish de-attribution.** Remove author names from lesson text and explanations, worst first: D8 (22), D6 (11), C6, D4, C8, D3. E.g. C3 "Boland & Goel: …", "Bakhoum and colleagues".
5. **HR before use.** Add a one-line "HR < 1 favours treatment (see X0)" note with a cite to C7 L3/quiz, C6 and C3, or make X0 a prerequisite of C7.
6. **I1 additions:**
   - cross-presentation (needed for C7 and cancer vaccines),
   - class switching and affinity maturation (needed for D4 antibody engineering),
   - Fc receptors / ADCC as a bridge to D4,
   - remove the "hallmark" glossary alias.
7. **F1:** teach base pairing (A–T 2 H-bonds, G–C 3) and purines vs pyrimidines in L1 or L3. **M1:** fix the telomere repeat count. **ME2:** add the PKM2 caveat.
8. **A "Cancer & drugs in 15 minutes" taster module** unlocked after F1.
9. **Coverage for a pharma role:**
   - a safety/toxicology lesson: DLT, therapeutic index, irAE/CRS management, pharmacovigilance;
   - haem-onc targeted drugs: BTK, FLT3, IDH, menin, venetoclax in AML;
   - radioligands, oncolytic viruses, TNM staging;
   - non-inferiority, crossover and OS dilution, NNT and absolute vs relative risk (in X0);
   - CMC and biosimilars.
10. **More predict items.** Have 2–3 per module, with at least one on a non-flow visual such as a cycle, timeline or compare table.

### UX builder
1. **Retry gating.** After a failed boss quiz:
   - serve fresh items or reworded missed concepts;
   - require redoing missed lesson checks or a short cooldown before retry.
2. **Draw boss quizzes from quiz items only, or weight them to quiz items.** Lesson checks were just seen.
3. **A real Kaplan–Meier visual.** X0 L3's "staircase" is rendered as horizontal bars (`scale`), with no steps, no censor ticks and no second arm. Build an interactive step plot: two arms, tick marks, a draggable 50% line, a number-at-risk row, and a toggle that censors a patient. Add a forest-plot/CI visual to X0 L4 (its flow is just a checklist).
4. **Typed-recall flashcards** (type, then reveal and self-grade). Start **new SRS items at a 1-day interval** (`logic.js newCard`).
5. **An interleaved "mixed boss"** (weekly or on demand) that draws from all passed modules.
6. **"Predict" on non-flow visual kinds**, using the same reveal mechanism for cycle, steps, compare and timeline visuals.
7. **Lesson-complete button label.** After finishing I1 L3, the screen offers "Next: lesson 2" (the first unfinished lesson). Label it "Next unfinished: Lesson 2 · B cells and antibodies".
