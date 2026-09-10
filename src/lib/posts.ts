import data from "@/data/posts.json";

/** Category pill on cards + the POST meta sidebar. */
export enum PostCategory {
  Product = "Product",
  Engineering = "Engineering",
  Company = "Company",
}

/**
 * A post body is an array of blocks, not an HTML/markdown blob — every block
 * maps to one design-system surface so posts can't drift off-brand, and the
 * whole thing stays JSON (no markdown parser, no runtime).
 *
 * Block `text` fields support a tiny inline syntax, rendered by `PostBody`:
 * `[label](https://…)`, `**bold**`, and `` `code` ``.
 */
export type PostBlock =
  /** Body paragraph. The first paragraph of a post renders one step larger. */
  | { type: "paragraph"; text: string }
  /** Section heading (renders as an h2 with the amber `//` marker). */
  | { type: "heading"; text: string }
  /** Bulleted list — amber `0x0n` markers, same rail as a project's highlights. */
  | { type: "list"; items: string[] }
  /** Pull quote with an optional attribution line. */
  | { type: "quote"; text: string; attribution?: string }
  /**
   * Screenshot. `src` must exist under `public/` (e.g. `/images/foo/bar.png`).
   * `width`/`height` are only the aspect-ratio hint used for srcset sizing —
   * the rendered image keeps its natural ratio.
   */
  | { type: "image"; src: string; alt: string; caption?: string; width?: number; height?: number }
  /** Terminal window — one array entry per line, no syntax highlighting. */
  | { type: "code"; lines: string[]; title?: string }
  /** Amber-tinted aside; add `href` + `linkLabel` for a call to action. */
  | { type: "callout"; text: string; title?: string; href?: string; linkLabel?: string };

/**
 * Source of truth for the blog: the `/blog` index and each `/blog/[slug]`
 * detail page. Add a post by appending an entry to `src/data/posts.json` —
 * order in the file doesn't matter, posts are sorted by `date`, newest first.
 */
export interface Post {
  /** URL slug — the `/blog/[slug]` route and React key. */
  slug: string;
  /** Headline. */
  title: string;
  /** Publish date, `YYYY-MM-DD`. Drives ordering and the displayed date. */
  date: string;
  /** Category pill + the CATEGORY meta. */
  category: PostCategory;
  /** One-line description used on cards and as the meta description. */
  summary: string;
  /** Detail hero lead sentence. */
  lead: string;
  /** The post itself. */
  body: PostBlock[];
  /** Condensed edition (~30% of `body`). Enables the full/short/tldr switch. */
  short?: PostBlock[];
  /** Glance edition (a bulleted list + a one-line "so what"). */
  tldr?: PostBlock[];
  /** Extra pills shown after the category (e.g. "Milemark", "Release"). */
  tags?: string[];
  /** Optional hero image; also the card tile. Falls back to the gradient tile. */
  cover?: string;
  /** 2–4 letters for the fallback tile watermark (e.g. "MM"). Defaults to "0x". */
  initials?: string;
  /** Byline. Defaults to "0x Code". */
  author?: string;
  /** Optional related project id (from `projects.json`) — renders a sidebar link. */
  project?: string;
  /** When true, this post is the large feature row on the blog index. */
  featured?: boolean;
  /** When true, the post is skipped entirely at build time. */
  draft?: boolean;
}

/** Published posts, newest first. Drafts never reach the build. */
export const posts: Post[] = (data as Post[])
  .filter((p) => !p.draft)
  .sort((a, b) => b.date.localeCompare(a.date));

/** `LOG.01`-style index label for a post's position in the list. */
export function logLabel(index: number): string {
  return `LOG.${String(index + 1).padStart(2, "0")}`;
}

/**
 * Human date for a `YYYY-MM-DD` string. Parsed and formatted in UTC so the
 * build output doesn't shift with the machine's timezone.
 */
export function formatDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-CA", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** The reading editions of a post, longest first. Only `full` is guaranteed. */
export const POST_MODES = ["full", "short", "tldr"] as const;
export type PostMode = (typeof POST_MODES)[number];

/** The block array for a mode, or `undefined` if the post doesn't ship that edition. */
export function postBlocks(post: Post, mode: PostMode): PostBlock[] | undefined {
  return mode === "full" ? post.body : post[mode];
}

/** Rough read time from the body text — "4 min read". Pass `blocks` to time another edition. */
export function readingTime(post: Post, blocks: PostBlock[] = post.body): string {
  const words = blocks.reduce((total, block) => {
    const text =
      block.type === "list" ? block.items.join(" ")
      : block.type === "code" ? block.lines.join(" ")
      : block.type === "image" ? `${block.caption ?? ""}`
      : block.text;
    return total + text.trim().split(/\s+/).filter(Boolean).length;
  }, post.lead.split(/\s+/).length);
  return `${Math.max(1, Math.round(words / 200))} min read`;
}

export function getPost(slug: string): Post | undefined {
  return posts.find((p) => p.slug === slug);
}

/** The featured post (or the newest, if none is flagged) + the remainder. */
export function getFeaturedPost(): { featured: Post; rest: Post[] } {
  const featured = posts.find((p) => p.featured) ?? posts[0];
  const rest = posts.filter((p) => p !== featured);
  return { featured, rest };
}

/** The `n` newest posts — for the home page / cross-links. */
export function getRecentPosts(n = 3): Post[] {
  return posts.slice(0, n);
}

/**
 * Neighbours for the detail page footer nav, in reading order (newer first).
 * Returns `undefined` at the ends rather than wrapping — a blog has a real
 * chronological start and end, unlike the projects carousel.
 */
export function getAdjacentPosts(slug: string): { newer?: Post; older?: Post; index: number } {
  const index = posts.findIndex((p) => p.slug === slug);
  return { newer: posts[index - 1], older: posts[index + 1], index };
}
