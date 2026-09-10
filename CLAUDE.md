# CLAUDE.md

Marketing site for 0x Code Limited: Home, Projects index, per-project case studies, Blog, About, Contact. Next.js 16 App Router, React 19, Tailwind v4 (PostCSS plugin), TypeScript strict, pnpm. No tests — `pnpm lint` and `pnpm build` are the checks.

Built on the **0x Code design system**: a dark-default, amber-accented "terminal / build-log" brand with a warm-paper light theme.

## Data

- `src/data/projects.json` and `src/data/posts.json` are the source of truth for every project and blog surface. Read them through `src/lib/projects.ts` / `src/lib/posts.ts`, never the JSON directly — the loaders own ordering (projects: array order; posts: `date` descending) and `posts.ts` drops `draft: true` entries.
- `public/images/` holds all project, post, and brand imagery. Every `images` / `cover` / `image` path in the JSON must match a file here.

Adding a project: use the `add-project` skill. Adding a post: [`docs/adding-a-post.md`](docs/adding-a-post.md).

## Components

`src/components/ox/` holds the design-system primitives. They are **server components styled with inline styles over CSS-variable tokens**; because a stylesheet `:hover` can't override an inline-set property, resting *and* hover/focus styles for interactive elements both live as `.ox-*` classes in `globals.css`. `Header`, `ThemeToggle`, and `ContactForm` are the only client components — keep it that way.

## Styling

The whole design system lives in `src/app/globals.css`:

- **Tokens** — `--ox-*` variables under `:root` (dark, the default) and `[data-theme="light"]` (warm paper). One amber accent (`--ox-accent`) over a near-black neutral ladder; `--ox-amber-fixed` stays amber in both themes (CTA fills).
- **Fonts** — Space Grotesk (display + body) and JetBrains Mono (every label, eyebrow, nav link, button, tag, code line), via `var(--ox-font-sans)` / `var(--ox-font-mono)`.
- **Layout** — `.ox-container` and the page grids (`.ox-hero`, `.ox-detail`, `.ox-grid-2`, …) collapse to one column under 880px.

Tailwind is still imported but the UI is built from the `ox` system, not utility classes. Theme is toggled by `ThemeToggle`, which flips `data-theme` on `<html>` and persists to `localStorage('0x-theme')`; an inline `beforeInteractive` script in `layout.tsx` applies it before first paint.

## Gotchas

- `src/app/better-bc-assessment/` and `src/app/exchange-widget/` are legacy 308 redirects to `/projects/<id>`, not page templates — don't scaffold from them. `better-bc-assessment/privacy/page.tsx` embeds `public/privacy.html` via `<iframe>`.
- `public/app-ads.txt` is served at the site root for ad-network verification; leave it there.
- `/blog/[slug]` sets `dynamicParams = false`, so an unknown slug 404s without a render — a new post must be in `posts.json` at build time.
