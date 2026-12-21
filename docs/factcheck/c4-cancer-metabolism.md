# Fact-check: c4-cancer-metabolism

**Verdict: PASS WITH FIXES**

Checker: independent fact-check agent, 2026-12-21. Method: every text, keyfact, pharma, visual, check, quiz item (incl. marked answers and distractors) and flashcard was read and back-tested against expert knowledge. All PubMed IDs in the module were retrieved with PubMed get_article_metadata (2026-12-21): every PMID exists and its DOI/title/first author/year match the citation. Abstracts were then read for the specific numbers and claims attributed to each paper (listed below).

## Changes made

| # | Before | After | Reason | Evidence |
|---|---|---|---|---|
| 1 | Lesson 4 text 1: "…is a **primary carbon source for the TCA cycle** in most tissues and in lung and pancreatic tumours." | "…is a **primary carbon source for the TCA cycle** in most tissues; in mouse lung and pancreatic tumours it contributed more TCA-cycle carbon than glucose (although glutamine contributed even more in the pancreatic tumours)." | Overstated: Hui et al. report lactate exceeds glucose as TCA carbon source in GEMM lung and pancreatic tumours, but glutamine contributes more than lactate in pancreatic cancer, so lactate is not "the primary" source there. | Hui 2017 abstract (PMID 29045397): "the contribution of circulating lactate to TCA cycle intermediates exceeds that of glucose, with glutamine making a larger contribution than lactate in pancreatic cancer." |
| 2 | Flow "Oncogenic drivers of nutrient use", node Glutaminase: group "kinase" | group "process" | The app displays the group as a label chip ("kinase"); glutaminase is an amidohydrolase, not a kinase – a learner would be misinformed. | Basic biochemistry; site/js/visuals.js shows group is rendered as a visible chip. |

## Flags for a human

- Faubert 2017 sentence ("especially in aggressive, high-FDG tumours") slightly merges two findings (lactate-use evidence was most apparent in high-FDG tumours; the ¹³C-lactate infusion showed extensive labelling). Acceptable; left as is.

## Sources verified

- Wise 2008 (19033189): PI3K/AKT glucose addiction, MYC glutaminolysis, independence from PI3K/AKT – match. Gao 2009 (19219026), Dang 2009 (19935646: R132, NADPH-dependent, R(−)-2HG, gliomas), Ward 2010, Xu 2011, Selak 2005, Isaacs 2005 – match.
- DiNardo 2018 (29860938): CR 21.6%, ORR 41.6%, differentiation syndrome – match. Stein 2017 (28588020): ORR 40.3%, differentiation syndrome – match.
- Pavlova & Thompson 2016 (26771115): six hallmarks, "few tumors display all six, but most display several" – match. Pauwels 1998 (9639291): GLUT, hexokinase trapping, "relatively aspecific" – match.
- Chang 2015 (26321679), Brand 2016 (27641098: NFAT, IFN-γ), Faubert 2017 (28985563), Hui 2017 (29045397) – checked (one fix above). Warburg 1956, Vander Heiden 2009, Semenza 2003, Pavlova 2022 metadata verified.

`node scripts/validate.mjs` passes for this module after any edits.
