---
name: generate-blog-images
description: Draw figures for a blog article markdown file and place them in it.
disable-model-invocation: true
argument-hint: <path/to/article.md>
---

# Generate Blog Images

Given an article at `blog/<name>.md`, draw **3–6 figures** — the first is the cover — render them into an `images/<topic>/` folder beside that markdown file, and place them in the markdown.

Figures are hand-authored SVG rendered by headless Chrome, not screenshots and not stock art. They carry the article's own claims: every number, label, and quote in a figure comes from the article.

## Steps

1. **Read the whole article** (path is `$ARGUMENTS`; ask if missing) and pick the figures. The cover is a title card: the article's idea in a phrase, not its full title. Each other figure sits at a **turn** in the argument — the place where the reader has just been asked to hold two things at once (a before/after, a threshold, a pipeline, a table's punchline). Done when you have a list where each entry names its one claim, its file name, and the paragraph it follows.
2. **Author each figure** as an SVG at `/tmp/blog-figures/<topic>/<file>.svg`, following the Figure spec below.
3. **Render** each to PNG:
   ```sh
   "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --disable-gpu \
     --hide-scrollbars --force-device-scale-factor=1 --window-size=1600,900 \
     --screenshot=<dir>/images/<topic>/<file>.png file:///tmp/blog-figures/<topic>/<file>.svg
   ```
   `<dir>` is the article's own folder (`blog/`), and `<topic>` a short kebab slug of the article (`001-how-we-designed-place-search.md` → `place-search`); reuse the folder if the article already has one.
4. **Look at every PNG** with the Read tool. Text clipped at an edge, two labels overlapping, a line running under a box, a shape crowding the margin — fix the SVG and re-render. Done when each PNG reads cleanly at a glance and its claim lands without the article beside it.
5. **Place them in the markdown.** The cover goes directly under the H1/subtitle block; each other figure goes after the paragraph it was picked for, as its own block:
   ```md
   ![Alt text describing the claim](images/<topic>/<file>.png)
   *Caption in the article's voice.*
   ```
   Leave the `-short` / `-tldr` companions alone. Done when every rendered PNG appears exactly once in the markdown and every path resolves to a file on disk.

## Figure spec

- **Canvas** 1600×900, opaque background rect. Margins of at least 80px; nothing touching an edge.
- **Palette** (light theme, from `src/app/globals.css`): background `#f4f1e9`, ink `#14130f`, muted `#5a5648`, faint line `#c9c4b6`, amber `#c2721c`. Amber is the accent — one idea per figure wears it, everything else is ink or muted.
- **Type** Helvetica/system sans; 44–64px for the headline, 26–32px for labels, 20–24px for captions. Bold only for the thing the eye should land on first.
- **Density** One claim, a handful of shapes. A figure with a paragraph in it is a paragraph; cut it back until the claim survives alone.
- **Vocabulary** Rounded-rect panels, hairline rules, arrows, a circled number, a struck-through word beside its amber replacement, a two-panel before/after. Numbers pulled straight from the article are the strongest figures.

## Shipping

The markdown draft is the writing surface, so the figures live beside it. To publish them, copy the folder to `public/images/blog/<topic>/` and add matching `image` blocks and a `cover` (paths `/images/blog/<topic>/<file>.png`) to the post's entry in `src/data/posts.json` — see [`docs/adding-a-post.md`](../../../docs/adding-a-post.md).
