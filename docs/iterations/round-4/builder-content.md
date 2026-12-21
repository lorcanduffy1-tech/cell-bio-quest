# Round 4: content builder notes

All sources below were retrieved this round, through PubMed metadata or by fetching FDA, EMA, ICH, NCI and eCFR pages. `node scripts/validate.mjs`, `node --test tests/` (47 passing) and `node scripts/build.mjs` all pass, with 47 modules and 362 glossary terms.

## New: the pharma-role pack (track `pharma`)

Each module has 4 lessons. Every lesson has a keyfact and a check.

| Module | Prereqs | Visuals (predict) | Quiz | Cards | Sources |
|---|---|---|---|---|---|
| `p1-drug-safety` (tier 3) | d1, x0 | 4 (4) | 19 | 9 | 17 |
| `p2-dose-finding-and-evidence` (tier 4) | x0, p1 | 4 (4) | 18 | 9 | 13 |
| `p3-haematological-malignancy-drugs` (tier 5) | d3, s4 | 4 (4) | 19 | 9 | 19 |

### p1: drug safety
- AE vs ADR, "unexpected", and serious vs severe, plus the 7- and 15-day expedited reporting rules. Source: ICH E2A PDF.
- CTCAE v6.0 (July 2025) general grades 1–5, including instrumental vs self-care ADL. Source: the NCI PDF.
- DLT and MTD.
- The revumenib QT dose-limiting toxicity as a real example.
- Why monitoring continues after approval:
  - FDA Step 3 and Step 5 pages;
  - ICH E2E limits of pre-approval data;
  - FAERS, MedWatch, Sentinel, MedDRA and E2B.
- Signals:
  - the EMA signal-management page and PRAC;
  - disproportionality (PRR, ROR, IC), with van Puijenbroek 2002 and Fusaroli 2024 on its limits.
- Boxed warning: 21 CFR 201.57 (c)(1), plus the 20-line limit from (a)(4).
- REMS: FDA page.
- EU RMP: EMA page.
- E2E safety specification and pharmacovigilance plan.
- Post-marketing dose changes. Source: Papachristos 2023.

### p2: dose finding and evidence
- 3+3 rules and their weaknesses, CRM, and the MTD at ≤33%. Source: Le Tourneau 2009.
- BOIN (Yuan 2016) and TITE-BOIN (Yuan 2018).
- Project Optimus: FDA page, the August 2024 final guidance PDF (quoted), and the 2021 launch date from Papachristos.
- Gao 2024 on the challenges.
- Step-up dosing examples: teclistamab (Moreau 2022, Lim 2024) and the venetoclax ramp-up.
- ARR, NNT and NNTH, and reporting requirements. Source: Mendes 2017.
- Real benefit–risk worked from trial numbers:
  - ADMIRAL risk difference of 18.6 points, so NNT ≈ 6;
  - VIALE-A OS 14.7 vs 9.6 months against grade ≥3 neutropenia of 42% vs 28%, so NNTH ≈ 7.
- The illustrative "same RRR, different baseline" table is labelled as illustrative.

### p3: haematological malignancy drugs
- BTK:
  - BCR → BTK → PLCγ2 flow with ibrutinib as a drug toggle;
  - RESONATE;
  - C481S and PLCγ2 resistance (Woyach 2014);
  - ELEVATE-RR: equal PFS and less AF;
  - pirtobrutinib and variant mutations (Tam 2025).
- Venetoclax:
  - CLL phase 1: 79% response, TLS controlled by the ramp-up, no MTD found;
  - VIALE-A in AML.
- FLT3: RATIFY (midostaurin) and ADMIRAL (gilteritinib).
- Menin: there is a flow diagram with revumenib as a drug toggle.
  - Status is given "as of the 2025–2026 sources": revumenib FDA approval in Nov 2024 for R/R KMT2A-translocated acute leukaemia, with CR/CRh 22.8%; a 2026 Blood paper reports ziftomenib's FDA approval for adult NPM1-mutated AML.
  - Differentiation syndrome, QT, and MEN1 resistance mutations are covered.
- Myeloma:
  - UPR rationale for proteasome inhibitors (Serrano-Del Valle 2019);
  - APEX for bortezomib;
  - lenalidomide → CRBN–CRL4 → IKZF1/3 (Krönke 2014);
  - pointers to teclistamab and ide-cel (KarMMa), linked to the D7 and X2 modules.

### Curriculum and glossary
- The three modules are added to `curriculum.json` with scope lines.
- 30 glossary terms were added, e.g. AE, ADR, SAE, CTCAE, DLT, MTD, safety signal, FAERS, boxed warning, REMS, RMP, CRM, BOIN, Project Optimus, NNT, NNTH, ARR, BTK, venetoclax, FLT3, menin inhibitor, differentiation syndrome, TLS, IMiD, BCMA, CLL and AML.
- "PRR" was dropped as an alias because it is already used elsewhere.

## Polish from the round-3 tester list
- **Second predict item** added to 9 modules: m1 (Meselson–Stahl conservative model), m2 (α-amanitin), s1 (PDE inhibition → cAMP), s3 (p16 loss → RB phosphorylation), s4 (caspase-8 → tBID), c2 (PTEN loss → PIP3), d1 (competitive inhibitor on the MM plot), f4 (non-competitive inhibitor) and d3 (imatinib DFG-out). Each one is reasoned from content its visual already shows and reuses that visual's existing citations.
- **D7 dates:** all exact approval dates in prose and in the timeline/compare labels are now years. The source citations keep their dates.
- **Author names in explanations** are replaced with neutral wording: C3 Boland & Goel, C6 Valastyan & Weinberg and Carmeliet & Jain, C8 Baylin & Jones, D6 Kaelin, and "Hanahan raised…" in C1 and C8. Names that are part of the history being taught are kept on purpose: Paget, Folkman, Nowell, Hanahan & Weinberg's framework, Knudson and Hartwell.

## Not done (and why)
- **F1 and D1 Lipinski "≥2 violations":** the retrievable Lipinski 2001 abstract (PubMed 11259830) gives only the four thresholds, not the "more than one violation" rule. I did not change the wording because I could not verify it this round.
- **I1 Fc/ADCC bridge:** not done (budget).
- **Remaining modules with one predict item:** about 33.
- **The PALOMA-2, CDK1 and TRACERx trivia items and the t0 case-count item:** not done.
- **Oncolytic viruses** from the tester's pharma list: not done.

## Notes for testers
- `p2` depends on `p1`, which makes a safety → dose → evidence route: d1 → x0 → p1 → p2. `p3` sits after d3 and s4. The UX builder could surface "x1 → p1 → p2 → p3" as the suggested pharma route.
- `p1` has 19 quiz items, `p3` has 19 and `p2` has 18.
