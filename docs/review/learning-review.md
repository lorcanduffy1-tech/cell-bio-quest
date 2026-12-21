# Cell Bio Quest: independent learning review

**Reviewer role:** I came to this fresh, as a science/engineering graduate starting a pharma job who wants to go from basic cell biology to cutting-edge cancer drugs. I judged only the product (site + content JSON). I did not read docs/ or the git history.
**Method:**
- I drove the app in headless Chrome (`/tmp/review/walk.mjs`, `/tmp/review/vis.mjs`; screenshots are in `/tmp/review/shots`). I took F1 as a learner: three lessons, one wrong answer per check on purpose, a failed boss quiz (60%), a retry (100%), the unlock, the daily review, Progress, Sources and About. I also opened a locked module.
- I rendered every visual type (24 kinds) and the mobile view at 390 px.
- I read these modules in full: F1, F4 (foundation); M1, S2 (mid-level); C2, C7 (cancer); D3, X1 (drugs/development); X3, X4 (cutting edge). I skimmed the rest with scripts: question types, flashcards, keyword coverage, prerequisite depth.

## Overall score: **7 / 10**

| Area | Score | One-line verdict |
|---|---|---|
| (a) Progression & prerequisites | 7 | Logical tree with a sensible, pharma-friendly early branch (D1 needs only F1→F4). Gaps: no immunology foundation; trial statistics are used before they are taught; the gate before any cancer content is long. |
| (b) Explanations | 7 | Accurate, specific and up to date, with excellent "Drug connection" cards. But the prose is dense and literature-review style (author–year in running text) with few analogies, and there is no glossary. |
| (c) Active recall & retention | 7 | Six question types, mostly applied and scenario-based ("You double the enzyme…", "A trial enrols lung, colon and thyroid cancers…"). Weakened by a fixed 10-question quiz you can retry at once, about 10–15% paper/date trivia in advanced modules, and term→definition flashcards. |
| (d) Visuals & interactivity | 6.5 | The 24 bespoke interactives (RTK cascade with drug toggles, dose–response sliders, synthetic-lethality truth table, PROTAC, cell) are good. The other ~125 of 152 visuals are tables, flow charts and timelines that mostly restate the text. |
| (e) Game feel & motivation | 6.5 | XP, levels, streak, daily goal, achievements, crowns and confetti are all there and polished. The loop is "read → one check → next", with no hearts/stakes, no variety of challenge type, and the daily goal is met by one module. |
| (f) Trust | 8.5 | Citation chips on every block, 638 sources with DOI/PMID links, and plain AI-authorship disclosure. The trial numbers I spot-checked are right (IPASS, FLAURA, BRIM-3, PALOMA-2, SOLAR-1, CodeBreaK100, Druker 2001, Slamon 2001). |
| (g) Usability | 6 | Clean, responsive, keyboard- and reduced-motion-aware. But a visible `null` appears on nearly every lesson card (see Bug 1). |

## Top strengths
1. **Pharma relevance throughout.** There are 79 "💊 Drug connection" cards, and they tie even F1 chemistry to Lipinski's rule of 5. F4 links inhibitor kinetics to statins and covalent drugs, and M1 ends with imetelstat. This is exactly what a pharma newcomer needs.
2. **Accuracy and currency.** The content is specific and correct where I checked: type I/II/allosteric kinase inhibitors, the asciminib myristoyl pocket and T315I, paradoxical RAF activation explaining BRAF+MEK, the PROTAC hook effect, and VERITAC-2 subgroup logic leading to a companion diagnostic.
3. **Questions test reasoning, not just recall.** Many are clinical or drug-discovery scenarios: the IPASS mutation-negative patient, choosing a model for a PD-1 combination study, hook-effect dose-finding, stabilised CDT1 causing re-replication. Every question has an explanation, and wrong answers show the right answer and why.
4. **Good scaffolding for the drug-development career path.** X1 covers HTS/Z′, hit-to-lead, preclinical models, IND, phases, OS/PFS/ORR, accelerated approval, EMA centralised procedure and basket/umbrella/platform trials. That is solid "day-one in pharma" literacy.
5. **Real spaced repetition.** It uses SM-2 with Again/Hard/Good/Easy and interval previews. Quiz questions as well as flashcards go into review, and there is a practise mode that doesn't change the schedule. Progress can be exported and imported.
6. **Strong trust signals.** Sources page, DOI/PMID, per-claim chips and an honest About page.

## Prioritised improvements (most impactful first)

1. **Fix the `null` text on every lesson card after the first (Bug 1).** It is on screen roughly 900 times across the course and undermines trust in a "carefully checked" product. While fixing it, keep the lesson title (or a compact "F1 · Lesson 1: Atoms and the bonds that matter" header) visible on every card. At the moment the title disappears after card 1.
2. **Make the boss quiz harder to game.** Right now the same 10 questions are reshuffled, "Retry quiz" is offered at once, and the results screen has just shown the correct answers, so I went from 60% to 100% in seconds. Instead:
   - Write a pool of about 20 questions per module and draw 10.
   - Or add a cooldown / "review the lessons first" gate before retrying.
   - On retry, swap in fresh variants of the questions that were missed.
3. **Add an "Immune system basics" foundation module** (innate vs adaptive, B cells and antibody production, T-cell subsets, MHC I/II, cytokines, tolerance) as a prerequisite for C7 and D4. Today all of immunology is squeezed into three paragraphs at the start of C7, and "B cell" never appears in the course. Yet D4 antibodies, D7 checkpoints/CAR-T and X2 ADCs/bispecifics, the hottest pharma areas, depend on it.
4. **Teach clinical-trial statistics before using them.** Hazard ratios, PFS and median OS appear in C6, D3, D4, D5, S3 and others, but "hazard ratio" is never defined anywhere, and PFS/OS are defined only in X1. X1 is placed in the "Cutting edge" track despite needing only D1.
   - Add a short "Reading a cancer trial" lesson to D1, or make X1 a prerequisite of the D-track. Cover HR, Kaplan–Meier curves, median survival, censoring, p-values vs clinical significance, RECIST response categories (RECIST is absent) and intention-to-treat.
   - Move X1 into the Pharmacology track.
5. **Add a glossary with hover/tap definitions and an acronym index.** Modules are dense with terms such as PCNA, CDT1, DFG-out, ESR1, CI-M6PR, TMB, ecDNA and MSI-H. A global glossary (auto-linking first use of each bolded term on a card, plus a Glossary page fed by the flashcards) would cut cognitive load a lot for a newcomer.
6. **Cut trivia from quizzes and flashcards; convert it to reasoning.**
   - About 35 of 414 quiz stems hinge on "In Le et al. (2015)…", "supported by Boland & Goel (2010)", "PCAWG identified ___ signatures" or "TMB-high was defined as ___ mutations/Mb". These are concentrated in C3, C8 and D8 (4–5 each).
   - Flashcards include "Farber 1948", "Huggins 1966 Nobel", "Lifileucel FDA 16 Feb 2024" and "Four most abundant elements".
   - Replace them with "why/what-if/which-drug-for-this-patient" items. Only about 20 of 390 flashcards ask why or how.
   - The chronology order questions in C2 and F4 print the year in each item, so they are trivially solvable. Remove the years.
7. **Rewrite lesson prose for a learner, not a reviewer.** Move author–year citations ("Pardoll, 2012; Marshall et al., 2018" in C7; "Burgers & Kunkel (2017) conclude…" in M1 explanations) out of the text and into the chips that already exist. Add one everyday analogy or a "big picture" opener per lesson; S2, C7 and X4 most need this. Quiz explanations should explain the mechanism rather than cite who said it: C2's "Maehama & Dixon (PTEN), Korinek et al. (APC)…" is an example to change.
8. **Turn more static visuals into "predict, then reveal" interactions.** The best interactives (RTK cascade drug toggles, synthetic-lethality table) ask the learner to manipulate a mechanism. Extend this to:
   - the cell-cycle checkpoints (toggle p53/RB loss → see CDK4/6 inhibitor effect),
   - apoptosis (BCL-2 vs venetoclax),
   - checkpoint blockade (PD-1/PD-L1, CTLA-4 timing),
   - the ADC (linker cleavage/bystander effect),
   - the Warburg effect (oxygen slider).

   Also have each visual end with a one-question "what would happen if…" prediction, and fix the PTEN flow diagram in C2, where the "dephosphorylates" label is hidden behind the PI3K node and the inhibition edge crosses the PI3K→PIP3 edge.
9. **Shorten the path to cancer content, or give an early taste.** C1 Hallmarks needs 9 prior modules and D3 Targeted therapy needs 13. A pharma newcomer will want a quick "Cancer & drugs in 15 minutes" overview module unlocked after F1, framing why each foundation matters, so motivation doesn't sag during 9 modules of biochemistry. The glycobiology track (G1, G2) gating D4 Antibodies may also feel like a detour; consider making G2 recommended rather than required for D4.
10. **Fill pharma-role coverage gaps.** Each of these is covered thinly or not at all:
    - radiopharmaceuticals/radioligands (only mentioned in X6),
    - cancer vaccines and oncolytic viruses (oncolytic: absent),
    - radiotherapy as the partner of DDR drugs,
    - tumour types, staging and grading (TNM is barely mentioned),
    - carcinogens/viruses/epidemiology (thin, mainly C1),
    - toxicology and safety (irAEs and CRS are brief; no module on toxicities, dose-limiting toxicity or therapeutic window in oncology),
    - biologics manufacturing/CMC and biosimilars (biosimilar appears once), which matter for a pharma engineering role.

    Consider a "Pharma in practice" track: CMC for biologics, safety/pharmacovigilance, biomarker and companion-diagnostic development, real-world evidence, HTA/market access.
11. **Strengthen game motivation.**
    - Add a lightweight "hearts" or accuracy streak within lessons.
    - Let learners retry a missed in-lesson check after seeing feedback (currently you just continue).
    - Raise the default daily goal or tie it to reviews (finishing one module gives 105/50 XP).
    - Add a weekly "mixed boss" that interleaves questions from several passed modules. Interleaving builds the cross-topic links that pharma work needs.
    - Show "next recommended module" on the home screen.
12. **Spaced review quality.** First-day reviews of items just seen in the quiz were "due today" immediately after passing (9 items). Start new items at a 1-day interval. Add a typed-answer mode for flashcards (recall rather than recognise-then-self-grade). The achievement toasts and confetti overlapped the first review card in my run; queue them until the card has been answered.

## Accuracy notes (red flags to verify; most content checked out)
- **X3:** VERITAC-2 ESR1-mutant hazard ratio is given as 0.58. I recall the published value as 0.57; please verify against ref 11. The 1 May 2026 FDA approval of vepdegestrant, its brand name "Veppanu" and Guardant360 CDx are near or after my knowledge, so I couldn't confirm them. Make sure refs 12–13 are the FDA label/press release.
- **M1:** "TTAGGG repeated 100 to 1000 times" (OpenStax wording). Human telomeres are about 5–15 kb, i.e. roughly 1,000–2,500 repeats. Consider "thousands of base pairs of TTAGGG repeats".
- **F1:** the quiz and flashcards test G–C = 3 H-bonds and purines vs pyrimidines, but neither is taught in F1's lessons. Spot-check other modules for quiz items not covered in the lesson.
- **Time-sensitive facts.** Approval dates and "first-ever" claims (first PROTAC, first telomerase inhibitor, tissue-agnostic firsts) date quickly. Add an "as of <date>" stamp on pharma cards.

## Bugs

**Bug 1: literal "null" shown above every lesson card except the first (high).**
Steps: open `#/module/f1-chemistry-of-life/lesson/0`, press Continue. "null" appears above the card in the top-left of the stage; see `/tmp/review/shots/L0-b5-visual.png` and `L0-b6-check.png`. It happens in every lesson and on every card type.
Cause: `site/js/app.js` `viewLesson.show()` does `sh.stage.append(i === 0 ? title : null, card)`. Native `Element.append(null)` inserts the text "null". Fix: `sh.stage.append(...(i === 0 ? [title, card] : [card]))`, or better, always append the title. The existing smoke test doesn't catch this; add an assertion that `.player-stage` text doesn't start with "null".

**Bug 2: the boss quiz can be passed by memorisation (medium, design bug).**
Steps: take a quiz and score 60%. The results page lists each missed question with its correct answer. Press Retry quiz: you get the same 10 questions shuffled and can score 100% at once, which unlocks the next modules (+70 XP, "Flawless" achievement).

**Bug 3: PTEN flow diagram label hidden (low).**
Steps: C2 lesson 3, card 4 ("PTEN opposes PI3K signalling"). The PTEN→PIP3 edge label is clipped behind the PI3K node (only "tes" is visible), and the red inhibition line crosses the blue PI3K→PIP3 arrow. Screenshot: `/tmp/review/shots/vis-flow.png`.

**Bug 4: the sticky lesson footer covers visual captions on a 900-px-tall window (low).**
Steps: at 1280×900, open D1 lesson 2 dose–response, C2 RTK cascade or C3 synthetic-lethality. The Back/Continue bar sits over the caption and help text ("Simplified teaching model. Try: RAS mutation + EGFR inhibitor…") until you scroll. Fix: add bottom padding to the stage equal to the footer height, or put the drug-toggle buttons above the diagram.

**Bug 5: achievement toasts and confetti cover the first review card (low).**
Steps: pass your first boss quiz, then go straight to Review → Start. Three toasts stack over the flashcard header. See `/tmp/review/shots/06-review-fc-flipped0.png`.

**Bug 6: "About" isn't visible in the mobile nav (low).**
Steps: open the site at a 390-px width. The bottom/top nav shows Learn, Review, Search, Sources and Progress; About is off-screen with no scroll affordance. See `/tmp/review/shots/m-tree.png`.

No JavaScript errors were logged during the learner walkthrough or when rendering all 24 visual types.
