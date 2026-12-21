# Fact-check: d3-targeted-therapy

**Verdict: PASS WITH FIXES**

## Changes made
| Location | Before | After | Reason | Evidence |
|---|---|---|---|---|
| Lesson 2, asciminib text block | "The FDA granted accelerated approval on 29 October 2021, including for chronic-phase CML carrying the **T315I** mutation." | "On 29 October 2021 the FDA approved it for chronic-phase CML previously treated with two or more tyrosine kinase inhibitors (an accelerated approval) and for chronic-phase CML carrying the **T315I** mutation." | Only the ≥2-prior-TKI indication was an accelerated approval. The T315I indication received full (regular) approval, so the old wording implied T315I was accelerated. | FDA approval page (source 7) lists the accelerated approval for ≥2 TKIs and a separate T315I approval. Novartis press release, 29 Oct 2021: "full approval for adult patients with Ph+ CML-CP with the T315I mutation". |

## Flags for a human
- Source 25 (Billard-Sandu 2020, CDK4/6 inhibitors in head and neck cancer) is cited for the general cyclin D–CDK4/6–RB G1/S statement. The abstract does support the statement, but a breast-cancer or general review would be a more natural source.
- Source 16 (Kwak 2010) carries a published correction (NEJM 2011;364:588). The cited 57% response rate is unaffected.
- The `rtk-cascade` bespoke visual has no `cite` (undefined). This looks like it is allowed by the validator.

## Sources verified
- PubMed: 1 (12006504), 5 (26529477), 6 (28329763; abstract states >80% of imatinib-treated patients survive >10 years), 16 (20979469), 17 (30360668), 22 (37256976), 25 (32162057).
- FDA web pages: 7 (asciminib, 29 Oct 2021), 14 (cobas 4800 BRAF V600 PMA P110020, decision 08/17/2011), 20 (alpelisib, 24 May 2019; therascreen; negative plasma result should be followed by a tissue test).
- Numbers back-tested from knowledge and matched: Druker 53/54; IPASS HRs 0.48 and 2.85; FLAURA 18.9 vs 10.2; BRIM-3 48% vs 5%; COMBI-v cuSCC 1%; Soda 6.7%; Kwak 57%; PALOMA-2 24.8 vs 14.5 and neutropenia 66.4%; SOLAR-1 11.0 vs 5.7.
