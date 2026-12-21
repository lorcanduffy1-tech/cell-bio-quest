# Fact-check protocol

You are an independent fact-checker. You did not write this content. Assume it may contain errors.

For each assigned module JSON in content/modules/:
1. Read every text, keyfact, pharma block, visual (labels/details), quiz question (including which answer is marked correct, and that distractors are actually wrong), explanation and flashcard.
2. Back-test each claim against your own expert knowledge of cell biology, biochemistry, oncology and pharmacology. Flag anything wrong, outdated, overstated, ambiguous, or where the marked quiz answer is wrong or debatable.
3. Check the citations: spot-check that PMIDs/DOIs exist and match the citation (mcp__PubMed__get_article_metadata / lookup_article_by_citation; WebFetch for FDA/NCI pages), and that the cited source plausibly supports the sentence. Check every source whose PMID/DOI looks suspicious, and at least a third of the rest.
4. Fix clear errors directly in the JSON with minimal edits (keep the format valid; run `node scripts/validate.mjs <file>`). If a fix needs a new source, only add one you have retrieved and confirmed. If you are not sure, do not edit: flag it instead.
5. Write docs/factcheck/<module-id>.md with: verdict (PASS / PASS WITH FIXES / NEEDS ATTENTION), a table of every change made (before -> after, reason, evidence), flags left for a human, and which sources you verified.

Do not make stylistic rewrites. Accuracy only.
