# Cell Bio Quest

A game-style learning app, in the spirit of Duolingo and Brilliant, that goes from the basics of cell biology to cancer mechanisms and cancer drugs, up to current techniques (ADCs, PROTACs, CAR-T, synthetic lethality and more).

- **Skill tree.** Modules are arranged by tier and coloured by track. Lines show prerequisites. To unlock the modules that build on a module, pass its boss quiz with at least 80%.
- **Lessons.** Content comes one card at a time: text, key facts, "Drug connection" cards, interactive diagrams and quick checks that you must answer before you continue.
- **Boss quizzes.** Six question types: multiple choice, select-all, true/false, fill-in-the-blank, ordering (drag or ▲/▼ buttons) and matching.
- **Daily review.** When you pass a module, its flashcards and questions join a spaced-repetition review (SM-2 style).
- **Motivation.** XP, levels, streaks, a daily goal, achievements and 0–3 mastery stars per module.
- **Cited content.** Every lesson block, explanation and flashcard has citation chips that open the full reference with a link to the source.
- **Accessible and portable.** Light and dark themes, full keyboard support, respects reduced motion, works down to 360 px wide. Runs from `file://` with no server and no dependencies.

> This is a learning aid, not a professional reference. Check against the cited sources and current labelling or guidelines before relying on anything for professional work.

## Run it

The site is static and has no build dependencies. Do one of the following:

- Open `site/index.html` directly in a browser. This works from `file://`.
- Serve the folder: `npx serve site`, then open the URL it prints.

Progress is stored in your browser's `localStorage`. To back it up or move it to another device, use **Progress → Export / Import**.

## Project layout

```
content/curriculum.json     module ids, titles, tracks, tiers, prerequisites, scope
content/modules/<id>.json   one file per module (lessons, quiz, flashcards, sources)
content/fixtures/           placeholder modules for testing the UI (never deployed)
docs/CONTENT_SPEC.md        the module JSON format + accuracy and pedagogy rules
scripts/validate.mjs        checks module files against the spec
scripts/build.mjs           bundles curriculum + modules into site/data/content.js
site/                       the app (index.html, css/, js/, data/content.js)
tests/                      unit tests for the pure logic (node:test)
```

## Adding or editing content

1. Add a module entry to `content/curriculum.json` (id, title, track, tier, prereqs, scope). A module that has no JSON file yet shows as **coming soon** on the tree.
2. Write `content/modules/<id>.json` following [`docs/CONTENT_SPEC.md`](docs/CONTENT_SPEC.md). Every factual block needs a `cite` that refers to a verified source in the module's `sources`.
3. Validate the file:
   ```sh
   node scripts/validate.mjs                                # all modules
   node scripts/validate.mjs content/modules/<id>.json      # one module
   ```
4. Rebuild the bundle the app loads:
   ```sh
   node scripts/build.mjs              # real content only (what gets deployed)
   node scripts/build.mjs --fixtures   # also include the placeholder test modules (local testing only)
   ```
   Commit the regenerated `site/data/content.js`. That way the site still works when opened straight from a checkout.

Lesson text uses a safe Markdown subset: `**bold**`, `*italic*`, `` `code` ``, lists and line breaks. Raw HTML is shown as plain text and never injected.

## Tests

```sh
node --test tests/
```

The tests cover the SM-2 scheduler, answer checking for every question type, unlock rules and mastery, XP and streaks, skill-tree and flow layout, the Markdown parser and search.

## Deploy (GitHub Pages)

`.github/workflows/pages.yml` runs on every push to `main`. It validates the content, runs the unit tests, builds `site/data/content.js` **without** fixtures (and fails if a fixture build slipped in), then deploys the `site/` folder with `actions/upload-pages-artifact` and `actions/deploy-pages`.

To turn this on once, go to the repository's **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.

All asset paths are relative, so the site works under a project sub-path such as `https://<user>.github.io/<repo>/`.
