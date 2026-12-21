# Round 3: content builder

Scope: content/ only. `node scripts/validate.mjs` passes for all 44 modules and the glossary. `node scripts/build.mjs` builds 44 modules. `node --test tests/` gives 45 passed and 0 failed.

## Done
- **Quiz pools: X2–X6 now have 18 items each** (they had 9–10). Every new item is cited to sources already in that module, and many are why or how items.
  - Each module gets one "program-team case" decision item: which modality fits this target? (TCR engager, LYTAC, covalent warhead, glutamine PET, radioligand.)
  - All four chronology "order these milestones" items (X3–X6) are replaced with mechanism or "what does this tell you" items.
  - X5's INDIGO "27.7 vs 11.1" number item is replaced with a "why was vorasidenib suited" item.
- **Flashcards:** approval-date and naming cards are rewritten as why/how cards:
  - X2: 6 cards
  - X3: 7 cards
  - X4: 5 cards
  - X5: 8 cards
  - X6: 6 cards
  - D7: TMB-H cut-off and "drug approved for CRS"
  - C1: "Enabling characteristics (2011)"
  - Exact approval dates are now gone from X-track flashcards.
- **De-attribution:** X5 "Bertozzi's group" is now "researchers".
- **I1:** new text block in lesson 2 on germinal centres, somatic hypermutation, affinity maturation, class switching and AID. Also 2 quiz items and 1 flashcard. Two new sources, retrieved and verified via PubMed:
  - Victora & Nussenzweig 2022, Annu Rev Immunol, PMID 35113731
  - Muramatsu et al. 2000, Cell, PMID 11007474
- **New module `t0-cancer-drugs-taster`** ("Cancer and drugs in 15 minutes"):
  - track `cancer`, tier 1, prereq f1; no module depends on it
  - 2 lessons with a steps visual and a compare visual (with a predict item)
  - 14 quiz items and 7 flashcards
  - 15 sources, all reused from C1, D2, D3, D7 and X2 (already verified there)

## Not done
- Fc receptors/ADCC bridge in I1.
- Pharma-role pack: pharmacovigilance, Project Optimus, NNT/absolute risk, BTK/FLT3/menin, oncolytic viruses.
- F1 Lipinski "≥2 violations" text.
- Remaining author mentions in C6, C8, D6, C3 and C1.
- S3 CDK1 true/false rewording; PALOMA-2 and C3 TRACERx trivia items.
- Exact dates in D7 prose.
- Second predict item per module.
- Flow edge-label overlaps from tester-ux (c2-2-3 and others). These need layout work or shorter labels; not attempted.
- UX: the skill tree may need to place t0 near the root and mark it "optional taster" (UX builder).
