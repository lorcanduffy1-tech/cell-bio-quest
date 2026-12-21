# Round 1: content builder notes

## What changed
- **New module `i1-immune-basics`** ("Immune system basics"; Foundations track, tier 1; prereqs f2 + f4; owner A). It has 4 lessons: innate vs adaptive, B cells and antibodies, T cells/MHC/antigen presentation, and cytokines/tolerance/Tregs. It includes 12 quiz items, 9 flashcards, 5 visuals (3 with `predict`) and an analogy opener. Sources (8, all retrieved this session): Marshall 2018 (PMC full text), OpenStax Biology 2e §42.1–42.4, Chen & Flies 2013, Neefjes 2011, Tanaka & Sakaguchi 2017. Added as a prereq of **c7** and **d4**.
- **New module `x0-clinical-trial-stats`** ("Reading clinical trials"; pharma track, tier 2; prereq d1). It covers phases, randomisation, ITT, blinding, OS/PFS/TTP/ORR/DoR, RECIST 1.1 thresholds and iRECIST, KM curves with a worked example, censoring, median survival, HR, CI/p-value, log-rank and subgroups/multiplicity. It has 11 quiz items, 9 flashcards and 4 visuals, each with a `predict`. Sources: FDA 2018 endpoints guidance (PDF), FDA phases page, Rich 2010 KM (PMC full text), Spruance 2004 HR, du Prel 2009, Zamboni 2025 ESR RECIST (PMC full text), Eisenhauer 2009, Gupta 2011 ITT, CONSORT 2010 (PMC full text). Added as a prereq of **d3, d4, d5, d6, d7, x1, x5**; x2/x3/x4/x6 inherit it.
- **x1-drug-development moved to the `pharma` track** (prereqs: d1 + x0).
- **content/glossary.json: 332 entries** `{term, aliases, definition, module}` covering all modules. I removed ambiguous aliases (ER, HR, AI, PD, "checkpoint", "methylation") so that, for example, HR in DNA repair is not linked to "hazard ratio".
- **Trivia cleanup:**
  - About 45 quiz stems no longer hinge on "In X et al. (year)…". Pure recall items became reasoning items: C3 Le-2015 ORR → *why* dMMR responds; PCAWG count → *what a signature means*; C5 CA-125 % → *best use*; C6 Luzzi → *where the inefficiency lies*; C7 Hodi medians → *read HR 0.66 + medians*; D3 imatinib MTD → therapeutic window; D6 BRACAnalysis name → why a companion diagnostic; D7 TMB cut-off → why TMB predicts response; D8 Engelman → bypass mechanism; F4 1913 → why rates saturate; M5 Murai → trapping explains toxicity; D7 "match scientist" → finding → therapy.
  - About 15 lesson checks were de-attributed in the same way.
  - The C2/F4 chronology order items no longer print years. C2 is now a causal discovery-to-drug chain.
  - About 135 author–year mentions were removed from lesson text and explanations. Parenthetical ones were deleted, since the citation chips remain; inline ones became "A 2013 study…", and awkward cases were hand-fixed. Eponyms (Knudson, Michaelis–Menten, Hanahan, Warburg…) are kept.
  - Flashcards: Farber (d2, x5), Huggins (d5), lifileucel (d7), "four elements" (f1) and Nowell were rewritten as why/what cards. Author–year parentheticals were stripped from card backs.
- **`predict` added to one visual block in every module** (41 existing + new modules), on the *block* (`block.predict`), which is what app.js reads. Each is a normal mcq/tf with explanation and cite from that module's sources.
- **Big-picture openers** with analogies were added to S2, C7 (recap of i1) and X4. i1 and x0 open with analogies in every lesson.

## Not done / why
- I did not verify any NCBI Bookshelf pages: the host is blocked by the proxy (403 and reCAPTCHA). I used OpenStax and PMC full texts instead.
- I did not make x0 a prereq of m5, c3, c6 or s3, although they quote HRs. Doing so would lengthen the path to cancer content. Testers: is a one-line "HR < 1 favours treatment; see Reading clinical trials" note enough there?
- Review item 10 (new tracks such as radiopharm, toxicology and CMC) and the quiz-pool expansion to about 20 per module are not done, because of budget.
- M1 telomere wording ("100–1000 repeats", OpenStax) is unchanged. I had no retrieved source giving kb length.
- The F1 lessons do not yet teach the G–C 3-H-bond and purine/pyrimidine facts that the quiz tests.

## Notes for testers
- **The VERITAC-2 HR of 0.58 is correct.** I re-checked the PubMed abstract (PMID 40454645): ESR1-mutant PFS 5.0 vs 2.1 mo, HR 0.58 (95% CI 0.43–0.78). The review's "0.57" was wrong.
- The i1 analogies ("security guards/detectives", "shop window") and the x0 "fair race" and "staircase" are deliberate simplifications.
- The x0 KM worked example reproduces Rich 2010 Table I. The RECIST "28% fall = SD" predict mirrors the ESR guidance's Fig. 2 example.
- `node scripts/validate.mjs`, `node scripts/build.mjs` (43 modules, 332 glossary terms) and `node --test tests/` (37/37) all pass.
