# Fact-check: c1-hallmarks

**Verdict: PASS**

Checker: independent fact-check agent, 2026-12-21. Method: every text, keyfact, pharma, visual, check, quiz item (incl. marked answers and distractors) and flashcard was read and back-tested against expert knowledge. All PubMed IDs in the module were retrieved with PubMed get_article_metadata (2026-12-21): every PMID exists and its DOI/title/first author/year match the citation. Abstracts were then read for the specific numbers and claims attributed to each paper (listed below).

## Changes made

None. No factual errors found.

## Flags for a human

- None of substance. Fearon & Vogelstein 1990 and Hanahan & Weinberg 2000 have no PubMed abstract; claims attributed to them are standard and consistent with the papers.

## Sources verified

- NCI "What is cancer?" page (WebFetch): definition, >100 types, benign vs malignant, carcinoma most common, sarcoma, leukaemia, lymphoma (T or B cells) – all match.
- Bray 2024 GLOBOCAN (PMID 38572751) abstract: ~20 M cases, 9.7 M deaths, 1 in 5 / 1 in 9 men / 1 in 12 women, lung 12.4%/18.7%, breast 11.6%, CRC 9.6%/9.3%, prostate 7.3%, stomach 4.9%/6.8%, liver 7.8%, breast deaths 6.9%, 4–5-fold regional variation, 35 M by 2050 – all match.
- Nowell 1976 (959840), Vogelstein 2013 (23539594: ~140 genes, 2–8 drivers), Kandoth 2013 (24132290: most tumours 2–6 SMG mutations), Hanahan & Weinberg 2011 (21376230), Hanahan 2022 (35022204) – abstracts match the text.
- PMIDs 10647931, 2188735 metadata verified.

`node scripts/validate.mjs` passes for this module after any edits.
