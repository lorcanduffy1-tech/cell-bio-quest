# Round 6: content builder

I only changed files in `content/`. `validate.mjs` passes with no warnings. `build.mjs` builds 47 modules, 367 glossary terms and 2 routes.

## 1. Oncolytic viruses: new lesson d7-immunotherapy `l5`
"Oncolytic viruses: infecting the tumour to vaccinate the patient".
- **Mechanism.** Selective replication, with defective antiviral defences in tumour cells. Immunogenic lysis releases antigens and danger signals. Dendritic cells then prime T cells, so the tumour acts as an in-situ vaccine. Sources: Kaufman 2015 *Nat Rev Drug Discov*, PMID 26323545; Liu 2003 *Gene Ther*, PMID 12595888.
- **T-VEC design.** Built from the HSV-1 JS1 clinical isolate. ICP34.5 is deleted (neurovirulence) and ICP47 is deleted (it blocks antigen presentation). It carries a human GM-CSF gene. Source: Liu 2003.
- **OPTiM trial.**
  - Durable response rate 16.3% vs 2.1% (OR 8.9).
  - Overall survival 23.3 vs 18.9 months, HR 0.79, P = .051, which was not significant.
  - Benefit was greatest in stage IIIB–IVM1a disease.
  - The only grade 3–4 adverse event in ≥2% of patients was cellulitis (2.1%).
  - Final complete-response rate 16.9% vs 0.7%.
  - Sources: Andtbacka 2015 *JCO*, PMID 26014293; final analysis 2019, PMID 31171039.
- **FDA approval, 27 Oct 2015.** First oncolytic viral therapy in the US. Indicated for local treatment of unresectable cutaneous, subcutaneous and nodal lesions in melanoma that has recurred after surgery. The limitation of use says it has not been shown to improve overall survival or to affect visceral metastases. Sources: Amgen press release; NCI Cancer Currents gives the 27 October date.
- **Other status (verified only):** G47Δ was approved in Japan for glioblastoma after a 19-patient phase 2 trial with 84.2% 1-year survival. Source: Todo 2022 *Nat Med*, PMID 35864254.
- **Visual.** A 5-step "injection → systemic immunity" sequence with a predict question: which lesions shrink? The answer uses the lesion-level data: 64% injected, 34% uninjected non-visceral, 15% visceral. Source: Andtbacka 2016 *Ann Surg Oncol*, PMID 27342831.
- **Also added:**
  - a pharma box;
  - a keyfact;
  - a check (answer A);
  - 4 quiz items (MCQ answer D, TF, match, MCQ answer B), with answer positions varied on purpose;
  - 3 flashcards;
  - 5 glossary terms: Oncolytic virus, Talimogene laherparepvec (T-VEC/Imlygic), In-situ vaccine, GM-CSF, Immunogenic cell death;
  - an extra sentence in the summary and a new objective.

## 2. Routes (`content/curriculum.json` → `routes`)
- `pharma` "Pharma career route" has 38 modules. It starts t0 → f1 → f4 → d1 → x0 → x1 → p1 → p2. Then it adds the biology needed for targets, and runs through every drug class (d2, d3, d5, d4, d7, d6, d8, p3), then x2, x3, x4, x6.
- `foundations-fast` "Fast track to cancer drugs" has 16 modules and ends at d3.
- Both routes are generated as the prerequisite closure of an ordered target list. A script checked that every module exists and that every module's prerequisites come before it. The validator also confirms both routes.

## 3. Tester nit (p3 "lymphoma")
Added a cited text block to p3 lesson 1: ibrutinib in relapsed or refractory mantle-cell lymphoma. Response rate 68% (21% complete), median PFS 13.9 months, n = 111. Source: Wang 2013 *NEJM*, PMID 23782157.

## Not done
- Answer-position bias in older items. Shuffling on first display is handled in the UX code (site/), not content.
