# Fact-check: c8-epigenetics-heterogeneity

**Verdict: PASS WITH FIXES**

Checker: independent fact-check agent, 2026-12-21. Method: every text, keyfact, pharma, visual, check, quiz item (incl. marked answers and distractors) and flashcard was read and back-tested against expert knowledge. All PubMed IDs in the module were retrieved with PubMed get_article_metadata (2026-12-21): every PMID exists and its DOI/title/first author/year match the citation. Abstracts were then read for the specific numbers and claims attributed to each paper (listed below).

## Changes made

| # | Before | After | Reason | Evidence |
|---|---|---|---|---|
| 1 | Flow "How IDH mutations rewire the methylome", node Mutant IDH1/2: group "kinase" | group "process" | Group label is shown to learners; IDH is a dehydrogenase, not a kinase. | Figueroa 2010 / Dang 2009 abstracts (PMIDs 21130701, 19935646). |
| 2 | Same flow, node TET2 function: group "tf" | group "process" | TET2 is an α-KG-dependent dioxygenase (as the node detail itself says), not a transcription factor. | Figueroa 2010 abstract: "the α-ketoglutarate-dependent enzyme TET2". |

## Flags for a human

- Visual "Two faces of DNA methylation" says global hypomethylation is "Not a drug target in itself" – an unsourced editorial statement (reasonable, but not supported by cited sources). Left for an editor.
- Q6 cloze accepts "H3K27me" as well as "H3K27me3"; slightly lenient for a question that asks for the trimethyl mark.

## Sources verified

- Herman 1998 (9618505), Feinberg & Vogelstein 1983 (6185846: 4 of 5 patients; progressive in a metastasis) – match.
- Ley 2010 (21067377): 62/281 (22.1%), R882, 12.3 vs 41.1 mo – match. Delhommeau 2009 (19474426): ~15%, in HSCs, preceded JAK2 V617F – match. Figueroa 2010 (21130701) – match. Morin 2010 (20081860): Tyr641, 21.7% GCB-DLBCL, 7.2% FL – match.
- Gounder 2020 (33035459): >90% INI1 loss, 62 patients (ORR 15% consistent with paper) – match. FDA tazemetostat page (WebFetch): accelerated approval 23 Jan 2020 – match.
- Bonnet & Dick 1997 (9212098), Al-Hajj 2003 (12629218), Quintana 2008 (19052619: ~25%, NSG mice), Sequist 2011 (21430269: 37 pts, 5 (14%) SCLC, all kept EGFR mutation, re-assessment) – match. Batlle & Clevers 2017, Hanahan 2022, Baylin & Jones 2011 metadata verified.

`node scripts/validate.mjs` passes for this module after any edits.
