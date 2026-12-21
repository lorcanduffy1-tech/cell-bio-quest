# Round 5: content builder

Scope: content/ only. No new modules.

## 1. Second predict item in every module
- Added 33 new `predict` MCQs. Each sits on a visual block that had none. Every module now has at least 2 predict items; before this round, 33 modules had 1.
- Each item asks the learner to reason from the visual (e.g. FH loss → pseudohypoxia; Lewis-negative → CA19-9 false negative; Lec1 + Endo H; PTCH1 loss → SMO inhibitor; KRAS G12D vs a Cys12 covalent inhibitor; PDX vs immunotherapy; ctDNA for MRD).
- Each is grounded in the module's own text and visual, and cites the source IDs already cited there.
- Modules: c1, c3–c8, d2, d4–d8, f1–f3, g1, g2, m3–m5, me1–me4, s2, t0, x1–x6.

## 2. Polish items from the round-4 learning report
- **p1 quiz 18 and p2 quiz 10** ("which drugs were dose-modified"): rewritten as why-items. p1 asks why the doses changed (the MTD approach was carried over from cytotoxic chemotherapy). p2 asks what that history teaches for planning dose-finding (compare several doses early). Citations: p1 [13]; p2 [5,4].
- **p3 revumenib wording:**
  - I checked the Lynch 2025 abstract (PMID 40437770). It does **not** call the n=57 analysis "interim", so I did not use that word.
  - The text now reads: "an analysis of 57 adult and paediatric patients from the phase 2 AUGMENT-101 trial … 22.8%; the review also reports longer follow-up of 104 patients for efficacy". All of this is stated in the abstract.
  - p3 quiz 11, a recall item on the indication and date, is now a mechanism item (blocks the KMT2A–menin interaction), cited to [11,10].
- **Trivia items:**
  - s3 quiz 7 (PALOMA-2 PFS number) is now "why palbociclib fails when RB is lost" [3,4].
  - s3 quiz 12 (CDK1 mouse-genetics true/false) is now an RB–E2F mechanism true/false [3,4].
  - t0 quiz 13 (GLOBOCAN case count) is now a benign-vs-malignant reasoning item [1].
  - Left unchanged:
    - c3's TRACERx items, which are already reasoning or HR-interpretation items;
    - the d3 PALOMA-2 toxicity item, which is clinically relevant.
- **X3 card 3:** now a why-card: why a PROTAC needs an E3 ligand, and that most use CRBN or VHL [3,1].
- **I1 Fc/ADCC bridge:**
  - Added the text block "The Fc bridge to drugs" to i1 lesson 2, after the antibody-classes text.
  - Added a new i1 source, de Taeye 2019, Antibodies 8:30 (PMID 31544836; already used in d4). I checked its abstract, which supports: the Fc engages FcγRs, FcRn and C1; subclass and glycosylation tune this; therapeutic cancer antibodies exploit it.
  - The ADCC/NK detail is handed off to the Antibodies module, where it is cited.
  - i1 card 5 now mentions Fc effector functions.

## Checks
- `node scripts/validate.mjs`: all modules ✓, no errors.
- `node scripts/build.mjs`: built 47 modules and 362 glossary terms.
- Side effect: f1 was re-serialised, so `7.0` became `7` in one scale value. The number itself is the same.
