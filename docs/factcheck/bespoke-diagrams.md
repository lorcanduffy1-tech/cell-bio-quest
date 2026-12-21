# Fact-check: hand-drawn (bespoke) diagrams

Files: site/js/bespoke.js and site/js/bespoke2.js. I read every label, tooltip, caption, step text and equation.

**Verdict: PASS (no edits needed).** `node --check` passes on both files.

| Diagram | Result | Notes |
|---|---|---|
| cell | OK | Organelle descriptions are correct: double nuclear envelope, non-membrane nucleolus, peroxisome VLCFA oxidation plus catalase, centrosome with centrioles, cytochrome c in mitochondria. |
| dna-helix | OK | A–T 2 H-bonds, G–C 3 H-bonds, antiparallel strands, ~10.5 bp/turn for B-DNA. The f3 module says "≈10", which is consistent. |
| replication-fork | OK | I checked the geometry. The leading strand's new DNA has its 5′ end distal and grows toward the fork. The lagging fragments grow away from the fork with primers at their 5′ ends. Templates are antiparallel to the new strands. Helicase is at the fork, topoisomerase ahead of it, ligase on the oldest fragments. RPA is named as the eukaryotic SSB. |
| central-dogma | OK | Reverse transcription is shown as a special case (retroviruses and telomerase). |
| membrane | OK | Outside is at the top and ATP is on the cytosolic face. The pump moves 3 Na⁺ out and 2 K⁺ in. Channels and carriers are passive. |
| enzyme-kinetics | OK | Code: competitive Km×(1+[I]/Ki); pure non-competitive Vmax/(1+[I]/Ki); uncompetitive Vmax and Km both ÷(1+[I]/Ki′). The equation shown is correct. |
| dose-response | OK | E = Emax·[D]ⁿ/(EC50ⁿ+[D]ⁿ), matching logic.js `hill`. The potency and efficacy wording is correct. |
| cell-cycle | OK | Cyclin D–CDK4/6 → RB → E2F, cyclin E/A–CDK2, cyclin B–CDK1, p53–p21, and the SAC are all correct. Minor: the restriction point and the G1/S DNA-damage checkpoint are merged into one marker, which is common in teaching. |
| apoptosis | OK | The pathways (FasL/TRAIL → FADD/caspase-8 → BID/tBID; BH3-only → BAX/BAK → MOMP → cytochrome c → Apaf-1/caspase-9 → caspase-3/7) and the venetoclax BH3-mimetic are correct. |
| rtk-cascade | OK | EGFR dimerisation and autophosphorylation, GRB2/SOS GEF, RAS GTP/GDP and GAPs, KRAS codon 12, BRAF V600E and MEK→ERK are correct. The note on a RAS mutation bypassing an EGFR inhibitor is correct. |
| warburg | OK | Net 2 ATP and 2 NADH, ≈30 ATP per glucose (with a caveat), LDH regenerating NAD⁺, FDG-PET, and the note that tumour mitochondria are functional are all correct. |
| n-glycan | OK | SNFG shapes and colours are correct. Linkages: complex core GlcNAcβ1-4GlcNAcβ1-4Man, α1-3/α1-6 arms, GlcNAcβ1-2, Galβ1-4, Sia α2-3/6, core Fuc α1-6. The Man9GlcNAc2 topology is correct (9 mannoses; terminal α1-2 linkages on the D1–D3 arms). |
| antibody | OK | VH/VL with CDRs, Fab = LC + VH-CH1, hinge disulfides, Fc = CH2+CH3, N297 glycan in CH2, FcRn and ~3-week half-life, afucosylation enhancing FcγRIIIa binding and ADCC. All correct. |
| adc | OK | DAR, internalisation, cleavable vs non-cleavable linkers, payload classes and the bystander effect are correct. The T-DM1 example is correct. |
| protac | OK | CRBN/VHL, ternary complex, E2/E3 ubiquitination, 26S proteasome, catalytic event-driven action and molecular glues are correct. |
| checkpoint | OK | CTLA-4 has higher affinity for B7 than CD28 and acts in priming. PD-1/PD-L1 acts in the tumour. The drug examples are correct. |
| car-t | OK | scFv, hinge, TM, CD28/4-1BB, CD3ζ ITAMs, leukapheresis, lenti/gamma-retroviral vectors, lymphodepletion, and CRS/ICANS are correct. Date-sensitive: "Approved products are autologous" was true of FDA-approved CAR-T as of my knowledge. Re-check if allogeneic products gain approval. |
| synthetic-lethality | OK | The BRCA/PARP example is correct, with a caveat about PARP trapping. |

## Changes made
None.
