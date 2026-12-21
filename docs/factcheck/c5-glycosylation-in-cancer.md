# Fact-check: c5-glycosylation-in-cancer

**Verdict: PASS WITH FIXES**

Checker: independent fact-check agent, 2026-12-21. Method: every text, keyfact, pharma, visual, check, quiz item (incl. marked answers and distractors) and flashcard was read and back-tested against expert knowledge. All PubMed IDs in the module were retrieved with PubMed get_article_metadata (2026-12-21): every PMID exists and its DOI/title/first author/year match the citation. Abstracts were then read for the specific numbers and claims attributed to each paper (listed below).

## Changes made

| # | Before | After | Reason | Evidence |
|---|---|---|---|---|
| 1 | Flow "From altered glycans to metastasis", node MGAT5: group "kinase" | group "process" | Group is shown to the learner as a label; MGAT5 is a glycosyltransferase, not a kinase. | Partridge 2004 abstract (PMID 15459394): "β1,6 N-acetylglucosaminyltransferase V (Mgat5)". |
| 2 | Flow "The sialic acid–Siglec glyco-immune checkpoint", node Sialyltransferases: group "kinase" | group "process" | Sialyltransferases are glycosyltransferases, not kinases. | Pearce & Läubli 2016 abstract (PMID 26518624). |

## Flags for a human

- None on content accuracy.

## Sources verified

- Ju & Cummings 2002 (12464682): Cosmc, X-linked Xq23, Jurkat normal T-synthase + mutant Cosmc, proteasome targeting – match.
- Ju 2008 (18339842): somatic Cosmc mutations, colon cancer/melanoma lines, cervical specimens – match. Dennis 1987 (2953071) – match. Granovsky 2000 (10700233) – match. Partridge 2004 (15459394) – match.
- Takada 1993 (7678075): 12 epithelial lines all E-selectin-dependent; 6 mostly colon/pancreas sLeA-dependent; lung and liver lines used sLeX – match.
- Magnani 1982 (7142214) – match. Ballehaninna 2012 (22811878): 79–81%, 82–90%, PPV 0.5–0.9%, Lewis-negative 5–10%, jaundice – match. Bast 1983 (6310399): 82% (83/101), 1% of 888, 6% of 143 benign, 93% (42/45) – match. Yin & Lloyd 2001 (11369781) – match.
- Jandus 2014 (24569453), Stanczak 2018 (30130255), Gray 2020 (32807964: αHER2–sialidase, Siglec-E, myeloid) – match. Pinho & Reis 2015 metadata verified.

`node scripts/validate.mjs` passes for this module after any edits.
