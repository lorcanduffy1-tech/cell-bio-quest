# Build/test iteration loop

Two builders and two testers improve Cell Bio Quest in rounds until the testers score it 10/10.
They communicate through this folder:

- `round-N/tester-learning.md`, `round-N/tester-ux.md`: tester reports (scores out of 10 per area + prioritised, specific fixes).
- `round-N/builder-content.md`, `round-N/builder-ux.md`: what each builder changed in response, what they could not do and why, and questions/notes for the testers.

Builders read the latest tester reports before starting. Testers read the latest builder notes, re-check every item they raised, and then look for new problems.

Areas scored: Learning (progression, explanations, active recall), Interactive diagrams, UI & ease of use, Overall.
Hard rules: every factual claim stays cited to a source actually retrieved; never weaken accuracy for polish;
`node scripts/validate.mjs`, `node --test tests/` and `node scripts/build.mjs` must pass.

## Direction from Lorcan (round 4 onwards)
This is mainly a learning tool for personal interest and a future pharma career, not a game. Do not add more game
mechanics (hearts, combos, extra animations). Judge and build for learning value, clarity, accuracy, diagrams and ease of use.
"Game feel" is no longer a scored area; light progress tracking (prerequisites, mastery, review) stays.
