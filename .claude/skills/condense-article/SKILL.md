---
name: condense-article
description: Generate -short and -tldr companions for a blog article markdown file.
disable-model-invocation: true
argument-hint: <path/to/article.md>
---

# Condense Article

Given an article at `<dir>/<name>.md`, write two companions beside it:

- `<dir>/<name>-short.md` — the **core** of the piece
- `<dir>/<name>-tldr.md` — the **gist** in a glance

Both are derived documents: every claim, number, and quote must be traceable to the original. Nothing new is invented, and nothing is generalised past what the original supports.

## Steps

1. **Read the whole article** (the path is `$ARGUMENTS`; ask if missing). Note its title, its argument arc (the sequence of sections that carry the reasoning), the load-bearing numbers and tables, and the voice (person, tense, register).
2. **Write the short version.** Target 25–35% of the original's word count. Keep the title (same H1) and one-line subtitle if present. Keep the arc: one paragraph or a tight table per section of the original, in the original order, in the original voice. Keep the numbers that decide something; drop anecdote, scene-setting, and repetition. Headings survive only where they mark a turn in the argument.
3. **Write the tldr version.** Under 150 words. Same H1, then a **TL;DR** label, then 3–7 bullets: one bullet per takeaway, each carrying the number or fact that proves it. End with a single-sentence "so what" if the original has one. Prose bullets, no headings, no tables.
4. **Check** both files against the original: every figure matches, the title is identical, the closing attribution/licence line of the original (if any) is carried into the short version verbatim.

Done when both files exist with the `-short` / `-tldr` suffix and the word-count targets hold (`wc -w` on all three).
