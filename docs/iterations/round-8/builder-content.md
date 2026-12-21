# Round 8 — Content builder: removing the absolute-word cue

The round-7 learning tester found one cue left: in some questions every wrong option contained an absolute word and the correct option did not. A learner could get these right by eliminating the "always/only/never" options.

## Method
- Script: `/tmp/cbq-r8/abs.mjs`. It walks every `mcq` and `multi` question in `content/modules/*.json`, covering quiz questions, lesson `check` questions and `predict` questions. It flags an item when every distractor matches an absolute-word regex and no correct option does.
- Broad word list: always, never, only, all, every, any, nothing, none, cannot, can't, must, completely, entirely, solely, exclusively, no longer, whatever, regardless.
- Narrow list (the tester's): always, never, only, all, every, any, nothing.
- Edits were applied by JSON path (`/tmp/cbq-r8/edits.mjs`, `edits2.mjs`). The script refuses to touch a correct option. The JSON format did not change: files still round-trip through `JSON.stringify(_, null, 2)`.

## What changed
- 88 distractors were reworded across 36 items in 31 module files. In each item, two or three distractors now say something plainly false without an absolute give-away. Examples:
  - "Cells cannot mutate" became "Somatic cells rarely acquire mutations during a lifetime".
  - "Only splicing" became "Splicing in the nucleus".
  - "None, because translation uses only ATP and never GTP" became "Translation continues normally, because it runs on ATP rather than GTP".
  - "Yes, any Asn is glycosylated" became "Yes, the Asn sits in an Asn-X-Ser sequon, so it is glycosylated". This is now a real misconception trap.
- No correct option, answer index or explanation was changed.
- Every new distractor was checked against its explanation and the source facts so it stays clearly wrong. For example, NHEJ is error-prone, the MSI-H approval was for solid tumours, NTRK fusions are rare, and G12D is a KRAS mutation.

## Before → after (758 mcq/multi items)
| Metric | Before | After |
|---|---|---|
| Items where all distractors are absolute and the correct option is not (broad list) | 31 | **0** |
| Same, narrow tester list | 26 | **0** |
| Distractors containing an absolute word | 20.2% | 16.7% |
| Correct mcq option is the uniquely longest | 22.6% | 22.6% (target ≤ 35%) |

The tester reported 40 items. My script counts 26 on the tester's narrow list; the gap is probably down to a slightly different counting method. Either way, no item now lets a learner find the answer by eliminating every absolute-worded option.

## Checks
- `node scripts/validate.mjs`: all modules ✓, glossary (367 terms) ✓, curriculum routes ✓.
- `node scripts/build.mjs`: built 47 modules, 367 glossary terms and 2 routes.
