# Cell Bio Quest: module content spec

Every module is one JSON file at `content/modules/<module-id>.json`. The module id, title,
prerequisites and scope come from `content/curriculum.json`. Validate with
`node scripts/validate.mjs content/modules/<module-id>.json` (no output errors = pass).

## Non-negotiable accuracy rules

1. **Every factual sentence must be backed by a source.** Every `text`, `keyfact`, quiz
   `explanation` and flashcard has a `cite` array of source ids from the module's `sources`.
2. **Only cite sources you have actually retrieved/verified in this session** (PubMed metadata,
   Scite/Consensus result, a fetched web page, NCBI Bookshelf page). Never cite from memory alone.
   Every source needs a working `url` (prefer `https://doi.org/...`, `https://pubmed.ncbi.nlm.nih.gov/<pmid>/`,
   or `https://www.ncbi.nlm.nih.gov/books/NBK.../`). Include `doi` and/or `pmid` when they exist.
3. Prefer: open textbooks on NCBI Bookshelf (Alberts *Molecular Biology of the Cell* 4e NBK21054;
   Lodish *Molecular Cell Biology* 4e NBK21475; Berg *Biochemistry* 5e NBK21154; Cooper *The Cell* 2e NBK9839;
   *Essentials of Glycobiology* 4e NBK579918), landmark primary papers, high-quality reviews (Nature Reviews,
   Cell, NEJM, Lancet, Annual Reviews), FDA/EMA approval notices and labels, NCI resources.
   For a textbook, cite the specific section/chapter page URL rather than the book's front page where possible.
4. Numbers, dates, drug names, approval years and gene names must match the source exactly. If sources
   disagree, say so in the text. If you are not sure of something, leave it out.
5. Mark anything that is a hypothesis or debated as such ("one proposed explanation is…").
6. For "cutting edge" items, give the status as of the source date (e.g. "phase 3 as of 2025").

## Pedagogy rules

- Write for a smart graduate (engineering/science background) new to biology. Plain English first,
  then the precise term. Define every acronym on first use in the module.
- 3–4 lessons per module; each lesson 2–5 `text` blocks of 40–120 words, at least one `keyfact`,
  at least one `check` (retrieval practice inside the lesson), and ideally one `visual`.
- Connect to the pharma angle whenever natural ("why this matters for drugs: …" via a `pharma` block).
- `quiz`: 8–12 questions mixing types; at least 3 types per module. Questions should test understanding
  and application, not just recall. Include plausible distractors. Every question has an `explanation`.
- `flashcards`: 6–12 for spaced repetition: short front, crisp back.

## JSON shape

```json
{
  "id": "m1-dna-replication",
  "title": "DNA replication",
  "summary": "One or two sentences shown on the skill tree.",
  "objectives": ["Explain why replication is semi-conservative", "..."],
  "lessons": [
    {
      "id": "l1",
      "title": "Copying the code",
      "blocks": [
        { "type": "text", "md": "Markdown allowed: **bold**, *italic*, `code`. No raw HTML.", "cite": [1] },
        { "type": "keyfact", "md": "One crisp fact worth memorising.", "cite": [1, 2] },
        { "type": "pharma", "md": "Why this matters for drugs.", "cite": [3] },
        { "type": "visual", "visual": { ...see below... }, "cite": [1] },
        { "type": "check", "question": { ...any quiz question object... } }
      ]
    }
  ],
  "quiz": [ ...question objects... ],
  "flashcards": [ { "front": "...", "back": "...", "cite": [1] } ],
  "sources": [
    { "id": 1, "citation": "Alberts B, et al. (2002). Molecular Biology of the Cell, 4th ed. Garland Science. Chapter 5: DNA Replication Mechanisms.",
      "url": "https://www.ncbi.nlm.nih.gov/books/NBK26850/", "doi": null, "pmid": null, "type": "textbook" }
  ]
}
```

`type` of source: `textbook` | `review` | `primary` | `regulatory` | `database` | `guideline` | `web`.

### Question objects (used in `quiz` and in `check` blocks)

Every question has `type`, `explanation` (markdown) and `cite` (array of source ids), plus:

- `mcq`: `q`, `options` (3–5 strings), `answer` (index, 0-based)
- `multi`: `q`, `options`, `answers` (array of indices; "select all that apply")
- `tf`: `q` (a statement), `answer` (true/false)
- `cloze`: `q` with exactly one `___` blank, `accept` (array of accepted answers, case-insensitive)
- `order`: `q`, `items` (array in the CORRECT order; the app shuffles them)
- `match`: `q`, `pairs` (array of `[left, right]`; 3–6 pairs)

### Visual objects (`visual` blocks)

The app renders these interactively. Pick whichever fits; use at least 2 visual blocks per module.

- `steps` – animated step-through of a process. `{ "kind": "steps", "title": "...", "steps": [ {"label": "...", "detail": "..."} ] }` (3–10 steps)
- `flow` – pathway / cause-effect graph, nodes clickable for detail. `{ "kind": "flow", "title": "...", "nodes": [ {"id": "egf", "label": "EGF", "detail": "...", "group": "ligand|receptor|kinase|tf|drug|metabolite|process|outcome|inhibitor"} ], "edges": [ {"from": "egf", "to": "egfr", "label": "binds", "type": "activates|inhibits|converts|leads"} ] }` (3–14 nodes, must be acyclic except where `cycle` makes more sense)
- `cycle` – circular process (cell cycle, TCA, cancer-immunity cycle). `{ "kind": "cycle", "title": "...", "stages": [ {"label": "...", "detail": "..."} ] }`
- `compare` – table. `{ "kind": "compare", "title": "...", "columns": ["", "A", "B"], "rows": [["Feature", "x", "y"]] }`
- `timeline` – `{ "kind": "timeline", "title": "...", "events": [ {"year": "1953", "label": "...", "detail": "..."} ] }`
- `scale` – orders of magnitude / quantities on a bar chart. `{ "kind": "scale", "title": "...", "unit": "...", "log": true, "items": [ {"label": "...", "value": 3.1e9, "detail": "..."} ] }`
- `bespoke` – a hand-built animated diagram. `{ "kind": "bespoke", "name": "<one of the list below>", "caption": "..." }`

Bespoke diagram names available: `cell`, `dna-helix`, `replication-fork`, `central-dogma`, `membrane`,
`enzyme-kinetics` (interactive Michaelis–Menten plot with sliders), `dose-response` (interactive sigmoid
with EC50/Emax sliders), `cell-cycle`, `apoptosis`, `rtk-cascade`, `warburg`, `n-glycan`, `antibody`,
`adc`, `protac`, `checkpoint`, `car-t`, `synthetic-lethality`.
