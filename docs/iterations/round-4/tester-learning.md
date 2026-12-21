# Round 4: learning tester report

**Method:** I read p1, p2 and p3 in full (every lesson, check, quiz item, card and source) and back-tested the claims against my own knowledge. I pulled PubMed metadata and abstracts for 18 of the 29 cited PMIDs. I re-checked the round-3 items with scripts and loaded the p1 study summary and the p3 module page in headless Chrome (no console errors).

## Scores (calibrated to rounds 1–3)

| Area | R3 | R4 | Why |
|---|---|---|---|
| Learning progression & coverage | 9 | **9.5** | The pharma pack fills the biggest gap: safety → dose → evidence → haem-onc drugs, with sensible prerequisites. Still missing: oncolytic viruses, the I1 Fc/ADCC bridge and a visible pharma route. |
| Explanations | 8.5 | **9** | p1–p3 are clear and practical. Good touches: serious vs severe, a worked NNT from real ADMIRAL and VIALE-A numbers, and saturation → Project Optimus. Author names are mostly gone from prose. |
| Active recall & retention | 9 | **9** | p1–p3 each have 4 predict items, 18–19 quiz items and why/how cards. The two "which drugs were dose-modified" items are recall of a list, though. 33 of 47 modules still have fewer than 2 predict items. Notes and the printable summary help revision. |
| Accuracy | — | **9.5** | Numbers check out against sources and my own knowledge (details below). One status statement is incomplete or imprecise. |
| **Overall learning value** | 9 | **9.5** | Now directly useful for a pharma role. Getting to 10 needs the remaining polish and one accuracy update. |

## Accuracy findings in p1–p3

**Verified correct:**
- ICH E2A definitions, the 7+8 and 15-day expedited-reporting rules, and the minimum criteria for a valid report.
- CTCAE general grades, including instrumental vs self-care ADL.
- The MTD definition of ≤33% DLTs, with typical targets of 20–33%.
- The van Puijenbroek "≥4 cases" finding.
- The REMS example and the boxed warning's 20-line limit.
- The dose-modified drug list and the 2021 Project Optimus launch (Papachristos abstract).
- BOIN containing 3+3 as a special case, and its lower overdosing than mTPI (Yuan 2016 abstract).
- Trial numbers:
  - RESONATE: HR 0.22 and 0.43; response 42.6% vs 4.1%.
  - Woyach: C481S in 5 of 6; PLCγ2 mutations in 2.
  - ELEVATE-RR: PFS 38.4 months in both arms; AF 9.4% vs 16.0%; AE discontinuations 14.7% vs 21.3%.
  - Venetoclax phase 1: 79% and 20%; TLS in 3 of 56; none in the expansion cohort of 60.
  - VIALE-A: OS 14.7 vs 9.6 months; HR 0.66; 66.4% vs 28.3%; neutropenia 42% vs 28%.
  - RATIFY: 3,277 screened, 717 randomised, HR 0.78.
  - ADMIRAL: 34.0% vs 15.3%; difference 18.6 points; OS 9.3 vs 5.6 months; HR 0.64.
  - APEX: response 38% vs 18%; TTP 6.22 vs 3.49 months; HR 0.55 and 0.57; grade 3–4 AEs 75% vs 60%.
  - MajesTEC-1: 63.0%; CRS 72.1% / grade 3 0.6%; dosing 0.06 → 0.3 → 1.5 mg/kg.
  - KarMMa: response 73%; CRS 84% / grade ≥3 5%.
- Revumenib: CR/CRh 22.8% (n=57), QT 12%, DS 29%/13% (Lynch abstract).
- Ziftomenib's MEN1-mutant profile: Miao 2026 shows T349M and G331R sensitive, M327I and G331D resistant.

**Citations:** all 18 PMIDs I checked exist and match their author, journal, year and title.

**Errors and imprecisions to fix:**

1. **Menin status is outdated or imprecise** (p3, lesson 3 "Status…" paragraph, keyfact, and the related quiz explanation).
   - "A 2026 paper reports that **ziftomenib** has received FDA approval for adults with NPM1-mutated AML." The approval (November 2025) is for **relapsed or refractory** NPM1-mutated AML. The source abstract drops that qualifier; the lesson should add it.
   - Revumenib's indication was also expanded in **October 2025** to R/R **NPM1-mutated** AML. The keyfact "(revumenib, FDA Nov 2024, KMT2A-rearranged; ziftomenib, NPM1-mutated)" implies otherwise.
   - Correction: add both points from a retrieved FDA source, or explicitly scope the text as "as of the Nov 2024 approval".
2. **Minor** (p3, Status paragraph): "approval… based on a phase 2 study… 22.8% of 57 patients."
   - That is the interim AUGMENT-101 analysis. FDA's label efficacy population was larger (about 104 patients, CR+CRh about 21%).
   - Suggest "an interim phase 2 analysis (n=57)".
3. **Nit:** the p3 summary says "leukaemia, lymphoma and myeloma", but there is no lymphoma-specific drug content. Either add one line (e.g. BTK inhibitors in mantle-cell lymphoma) or drop "lymphoma".

## Round-3 items: fixed vs open

**Fixed:**
- the pharma pack (p1–p3);
- the NNT and absolute vs relative risk material (in p2, not x0, which is fine);
- haem-onc BTK, FLT3, menin and venetoclax coverage;
- second predict items in 9 modules;
- years only in the D7 prose;
- author names removed from prose;
- "Optional taster" label for t0.

**Open:**
- oncolytic viruses;
- the I1 Fc/ADCC bridge;
- Lipinski "≥2 violations" (the builder could not verify it; Lipinski 2001's full text does state "more than one" violation, but leaving it unchanged is acceptable);
- the PALOMA-2 / TRACERx / CDK1 trivia items (still present in s3, c3 and d3) and the t0 GLOBOCAN case-count item;
- the X3 "Most-used E3 ligases" card;
- 33 modules with fewer than 2 predict items;
- a suggested pharma route through the tree.

## Remaining fixes to reach 10
1. **Menin status:** fix it as above. Also turn the two "which drugs were dose-modified" items (p1, p2) into a why-item, e.g. "Why were these doses cut after approval?"
2. **Predict items:** add a second one to the remaining 33 modules, at least the C, S and X tracks.
3. **Polish sweep:**
   - replace the PALOMA-2, TRACERx, CDK1 and t0 case-count items with mechanism items;
   - turn the X3 E3 card into a why-card;
   - add the I1 Fc/ADCC bridge and a short oncolytic-virus lesson (e.g. T-VEC);
   - surface "x0 → p1 → p2 → p3" as a suggested pharma route.
