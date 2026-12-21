# Fact-check: d1-pharmacology-basics

**Verdict: PASS**

Checker: independent fact-check agent, 2026-12-21. Method: every text, keyfact, pharma, visual, check, quiz item (incl. marked answers and distractors) and flashcard was read and back-tested against expert knowledge. All PubMed IDs in the module were retrieved with PubMed get_article_metadata (2026-12-21): every PMID exists and its DOI/title/first author/year match the citation. Abstracts were then read for the specific numbers and claims attributed to each paper (listed below).

## Changes made

None. No factual errors found.

## Flags for a human

- StatPearls "Pharmacokinetics" (NBK557744) could not be retrieved (NCBI reCAPTCHA page). The statements cited to it (bioavailability, first-pass, Vd, clearance, t½ ∝ Vd/CL, steady state in 4–5 half-lives ≈94–97% eliminated, first- vs zero-order with alcohol/phenytoin) are standard and correct by my own back-testing, but their wording against the source was not confirmed.
- The heart-rate EC50 example (40% max drop → EC50 gives 20%) is an illustrative example, not on the cited Pharmacology Education Project page; the arithmetic and concept are correct.
- Nuance: the text (and source) say a non-competitive antagonist shifts the curve right AND lowers Emax. Strictly, without receptor reserve a pure non-competitive antagonist mainly depresses Emax with little shift. Matches the cited source, so not edited.

## Sources verified

- Santos 2017 full text (PMC6314433, WebFetch): 1,578 drugs, 893 targets, 667 human proteins; 44%/70%; GPCR 12/33, ion channels 19/18, kinases 10/3, NR 3/16; kinase drugs almost all category L; 20 PKIs since 2011 = 28% of kinase-modulating drugs – all match.
- Pharmacology Education Project pharmacodynamics page (WebFetch): affinity, efficacy, potency, Emax/2, partial agonist, competitive/non-competitive/irreversible antagonists – match.
- StatPearls ED50 (NBK538269, WebFetch): TI = TD50/ED50, LD50 in preclinical studies, warfarin/lithium/theophylline narrow TI – match.
- LibreTexts "Mechanisms of Enzyme Inhibition" (WebFetch): competitive Vmax unchanged/Km up; non-competitive binds E and ES equally, Km unchanged, Vmax down – match.
- Zanger & Schwab 2013 (23333322): 57 CYPs, ~a dozen in CYP1–3 metabolise 70–80% – match. Craik 2013 (23253135): <500 Da vs >5000 Da, specificity, permeability – match. Ferl 2016 (26461173): SC route, lymphatics, catabolism and TMDD, liver metabolism for small molecules – match.
- Lipinski 2001, Doak 2014, Muller & Milton 2012, Johnson & Goody 2011, Cheng & Prusoff 1973 (4202581), Holdgate 2018 metadata verified.

`node scripts/validate.mjs` passes for this module after any edits.
