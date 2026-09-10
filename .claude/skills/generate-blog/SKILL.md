---
name: generate-blog
description: Publish a blog draft to the site — markdown editions in, a posts.json entry out.
disable-model-invocation: true
argument-hint: <path/to/article.md>
---

# Generate Blog

Given a draft at `blog/<name>/<name>.md`, ship it: **one** `Post` entry appended to `src/data/posts.json`, carrying all three **editions** (full, short, tldr), plus its figures copied into `public/images/blog/<topic>/`.

`/blog/[slug]` is dynamic and prerenders every published entry, so there is no page to scaffold — data and images only. Field shapes live in [`docs/adding-a-post.md`](../../../docs/adding-a-post.md) and the `Post` interface in `src/lib/posts.ts`; read them rather than guessing a key.

## Preflight

Run both checks before writing anything.

- **Editions.** `<name>-short.md` and `<name>-tldr.md` must sit beside the article — they feed the `short` / `tldr` fields the reading switch renders. Either missing: stop, and tell the user to run `/summarize-blog <path>` first.
- **Figures.** Count the `![…](…)` lines in the article. Zero: ask the user whether that's intentional, and offer `/generate-blog-images <path>`. This is not a blocker — on "continue", ship a post with no `cover` and no `image` blocks.

## Steps

1. **Read all three editions** end to end (article path is `$ARGUMENTS`; ask if missing). Note the H1, the subtitle line under it, the figures and their captions, and the closing attribution line if there is one. Done when you can name the post's one claim in a sentence.
2. **Convert each edition to blocks** using the mapping below. Done when every line of every edition has landed in a block or been deliberately dropped (rules, the H1/subtitle, the `**TL;DR**` label).
3. **Derive the entry fields.** `slug` (kebab, unique against existing entries, and it is the permanent URL), `title` (the H1, sentence case), `date` (`YYYY-MM-DD`; ask if the draft doesn't say), `category` (`Product` | `Engineering` | `Company`), `summary` (one card sentence, capability-focused), `lead` (the subtitle, or one hero sentence), `tags`, `initials`, `project` (a `projects.json` id when the post is about one — it renders a sidebar link). Done when every required field is filled and the narrative ones match the article's voice.
4. **Ship the figures.** `cp -R blog/<name>/images/<topic> public/images/blog/<topic>`, then rewrite every image path to `/images/blog/<topic>/<file>.png`. The cover card is the first figure — set it as `cover` and leave it out of `body`. Done when every `cover`/`image` path in the entry resolves to a file under `public/`.
5. **Append the entry** to `src/data/posts.json` (2-space indent, trailing newline, no reordering or reformatting of existing entries). Only one post carries `featured`; move it only if the user asks.
6. **Verify.** `pnpm lint` and `pnpm build` must both pass — the build is what catches a missing image, a bad enum, or a field the `Post` type rejects. Done when both are green and you've told the user the `/blog/<slug>` URL to visit with `pnpm dev`.

## Block mapping

| markdown | block |
|---|---|
| `## Heading` | `heading` |
| paragraph | `paragraph` |
| `- item` run | one `list` with `items` |
| `> line` | `quote` (`attribution` when the source is named) |
| table | `code` — columns padded into mono lines, `title` naming what the table measures |
| ``` fence | `code` with one `lines` entry per line |
| `![alt](path)` + `*caption*` | `image` (`src`, `alt`, `caption`) |
| `---`, H1, subtitle | dropped — the H1 and subtitle become `title` and `lead` |

The tldr edition converts to a single `list` of its bullets plus a `quote` holding the closing one-liner; its `**TL;DR**` label is dropped, since the switch already labels it.

Inside block text the only inline syntax `PostBody` parses is `[label](href)`, `**bold**`, and `` `code` ``. Italics have no rendering surface — rephrase for emphasis or drop the markers, rather than leaving `*asterisks*` to render literally. Use curly quotes in prose.

## Things to avoid

- Don't leave an edition out because it was short — a post that ships `body` alone renders with no switch at all.
- Don't reference an image path you haven't copied into `public/images/blog/`; the hero and tile 404 silently in dev and fail the build.
- Don't rewrite the article's claims. Numbers, quotes, and figures move across verbatim.
- Don't change a published `slug`; it is the URL, and `/blog/[slug]` sets `dynamicParams = false`, so an unknown one 404s without a render.
