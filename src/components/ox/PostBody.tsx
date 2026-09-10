import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import TerminalWindow from "./TerminalWindow";
import type { PostBlock } from "@/lib/posts";

const MEASURE = 680;

/** `[label](href)` · `**bold**` · `` `code` `` — the whole inline vocabulary. */
const INLINE = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|`([^`]+)`/g;

function InlineLink({ href, children }: { href: string; children: ReactNode }) {
  if (/^https?:\/\//.test(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  }
  return <Link href={href}>{children}</Link>;
}

/** Turns a block's `text` into nodes. Anything unmatched stays plain text. */
function inline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let cursor = 0;

  for (const match of text.matchAll(INLINE)) {
    const [full, label, href, bold, code] = match;
    const at = match.index ?? 0;
    if (at > cursor) nodes.push(text.slice(cursor, at));

    if (href) {
      nodes.push(
        <InlineLink key={at} href={href}>
          {label}
        </InlineLink>,
      );
    } else if (bold) {
      nodes.push(
        <strong key={at} style={{ color: "var(--ox-ink)", fontWeight: 600 }}>
          {bold}
        </strong>,
      );
    } else {
      nodes.push(<code key={at}>{code}</code>);
    }
    cursor = at + full.length;
  }

  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

function Block({ block, first }: { block: PostBlock; first: boolean }) {
  switch (block.type) {
    case "heading":
      return (
        <h2
          style={{
            font: "700 26px/1.25 var(--ox-font-sans)",
            letterSpacing: "-.015em",
            color: "var(--ox-ink)",
            margin: "48px 0 18px",
            maxWidth: MEASURE,
          }}
        >
          <span style={{ font: "500 15px var(--ox-font-mono)", color: "var(--ox-accent)", marginRight: 10 }}>{"//"}</span>
          {block.text}
        </h2>
      );

    case "paragraph":
      return (
        <p
          style={{
            font: `400 ${first ? "18px" : "16.5px"}/1.75 var(--ox-font-sans)`,
            color: first ? "var(--ox-ink-2)" : "var(--ox-text-muted)",
            margin: "0 0 22px",
            maxWidth: MEASURE,
          }}
        >
          {inline(block.text)}
        </p>
      );

    case "list":
      return (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 1,
            background: "var(--ox-line)",
            border: "1px solid var(--ox-line)",
            borderRadius: 12,
            overflow: "hidden",
            margin: "6px 0 30px",
            maxWidth: MEASURE,
          }}
        >
          {block.items.map((item, i) => (
            <div key={item} style={{ display: "flex", gap: 16, alignItems: "flex-start", padding: "18px 22px", background: "var(--ox-surface)" }}>
              <span style={{ font: "600 12px var(--ox-font-mono)", color: "var(--ox-accent)", marginTop: 3 }}>
                0x0{i + 1}
              </span>
              <span style={{ font: "400 15.5px/1.6 var(--ox-font-sans)", color: "var(--ox-ink-2)" }}>{inline(item)}</span>
            </div>
          ))}
        </div>
      );

    case "quote":
      return (
        <blockquote
          style={{
            borderLeft: "2px solid var(--ox-accent)",
            padding: "4px 0 4px 24px",
            margin: "10px 0 30px",
            maxWidth: MEASURE,
          }}
        >
          <p style={{ font: "500 19px/1.6 var(--ox-font-sans)", color: "var(--ox-ink)", margin: 0 }}>{inline(block.text)}</p>
          {block.attribution && (
            <footer style={{ font: "500 12px var(--ox-font-mono)", color: "var(--ox-text-faint)", marginTop: 12 }}>
              — {block.attribution}
            </footer>
          )}
        </blockquote>
      );

    case "image":
      return (
        <figure style={{ margin: "8px 0 34px" }}>
          <div style={{ border: "1px solid var(--ox-line)", borderRadius: 12, overflow: "hidden", background: "var(--ox-inset)", lineHeight: 0 }}>
            <Image
              src={block.src}
              alt={block.alt}
              width={block.width ?? 1600}
              height={block.height ?? 900}
              sizes="(max-width: 880px) 100vw, 820px"
              style={{ width: "100%", height: "auto" }}
            />
          </div>
          {block.caption && (
            <figcaption style={{ font: "500 12px var(--ox-font-mono)", color: "var(--ox-text-faint)", marginTop: 12 }}>
              {block.caption}
            </figcaption>
          )}
        </figure>
      );

    case "code":
      return (
        <TerminalWindow title={block.title ?? "~/0x-code"} lifted={false} style={{ margin: "8px 0 34px" }}>
          {block.lines.map((line, i) => (
            <div key={i} style={{ color: "var(--ox-text-muted)", whiteSpace: "pre-wrap" }}>
              {line || " "}
            </div>
          ))}
        </TerminalWindow>
      );

    case "callout":
      return (
        <aside
          style={{
            border: "1px solid var(--ox-amber-line)",
            background: "var(--ox-chip)",
            borderRadius: 12,
            padding: "22px 24px",
            margin: "8px 0 34px",
            maxWidth: MEASURE,
          }}
        >
          {block.title && (
            <div style={{ font: "500 11px var(--ox-font-mono)", color: "var(--ox-accent)", letterSpacing: ".08em", marginBottom: 10 }}>
              {block.title.toUpperCase()}
            </div>
          )}
          <p style={{ font: "400 15.5px/1.65 var(--ox-font-sans)", color: "var(--ox-ink-2)", margin: 0 }}>{inline(block.text)}</p>
          {block.href && (
            <div style={{ marginTop: 16, font: "600 13px var(--ox-font-mono)" }}>
              <InlineLink href={block.href}>{block.linkLabel ?? "Read more"} →</InlineLink>
            </div>
          )}
        </aside>
      );
  }
}

/**
 * Renders a post's block array. Every block type maps to one design-system
 * surface, so a post written in JSON can't drift off-brand. Link/`code`
 * styling inside body copy lives on `.ox-post-body` in globals.css.
 */
export default function PostBody({ blocks }: { blocks: PostBlock[] }) {
  // The opening paragraph renders one step larger, like a project's overview.
  const lead = blocks.findIndex((b) => b.type === "paragraph");

  return (
    <div className="ox-post-body">
      {blocks.map((block, i) => (
        <Block key={i} block={block} first={i === lead} />
      ))}
    </div>
  );
}
