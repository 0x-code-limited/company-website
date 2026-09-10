# Adding a post

Data + images only — `/blog/[slug]` is dynamic and prerenders every published entry at build time. No route scaffolding.

1. Append an entry to `src/data/posts.json`. Shape (`Post` in `src/lib/posts.ts`):
   - Required: `slug`, `title`, `date` (`YYYY-MM-DD` — drives ordering and the displayed date, formatted in UTC so builds are timezone-stable), `category` (`"Product"`, `"Engineering"`, or `"Company"`), `summary` (card text + meta description), `lead` (hero sentence), `body` (block array).
   - Optional: `tags` (extra muted pills), `cover` (hero + card image), `initials` (fallback tile watermark, defaults to `0x`), `author` (defaults to `0x Code`), `project` (a `projects.json` id → sidebar link to the case study), `featured` (true → the large feature row on `/blog`), `draft` (true → excluded from the build entirely).
2. Write `body` as blocks — one block per design-system surface, no markdown parser involved: `paragraph`, `heading`, `list` (`items`), `quote` (`text`, `attribution`), `image` (`src`, `alt`, `caption`), `code` (`lines`, `title` → a `TerminalWindow`), `callout` (`text`, `title`, `href`, `linkLabel`). The first `paragraph` renders one step larger as the lead.
3. Inside any block `text`/`items`, the only inline syntax is `[label](href)`, `**bold**`, and `` `code` `` — parsed by `PostBody`. Absolute `http(s)` links open in a new tab; anything else routes through `next/link`.
4. Drop any referenced `cover`/`image` files into `public/images/`.
5. Optional: add `short` and/or `tldr` block arrays (same block vocabulary) to enable the full / short / tldr switch above the article. The `summarize-blog` skill derives both from a markdown draft in `blog/`.

Longform drafts live as markdown in `blog/`; they are the writing surface, `posts.json` is what ships.

Figures for a draft: the `generate-blog-images` skill draws 3–6 of them into `blog/images/<topic>/` and places them in the markdown.

Publishing a finished draft: the `generate-blog` skill does steps 1–4 above from the three markdown editions.
