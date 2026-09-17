import Card from "./Card";
import ProjectMedia from "./ProjectMedia";
import Tag from "./Tag";
import { formatDate, readingTime, type Post } from "@/lib/posts";

/**
 * A post tile — the blog index grid and any "latest writing" strip. `variant`
 * switches between the large feature row (media beside copy) and the standard
 * grid card, mirroring the projects index.
 */
export default function PostCard({
  post,
  variant = "grid",
  priority = false,
}: {
  post: Post;
  variant?: "grid" | "feature";
  priority?: boolean;
}) {
  const feature = variant === "feature";

  const meta = (
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
      <Tag>{post.category}</Tag>
      <span style={{ font: "500 11.5px var(--ox-font-mono)", color: "var(--ox-text-faint)" }}>
        {formatDate(post.date)} · {readingTime(post)}
      </span>
    </div>
  );

  return (
    <Card href={`/blog/${post.slug}`} interactive padded={false} className={feature ? "ox-feature" : undefined}>
      <ProjectMedia
        initials={post.initials ?? "0x"}
        image={post.cover}
        label={post.date}
        height={feature ? undefined : 180}
        fontSize={feature ? 56 : 40}
        inset={feature ? 18 : 14}
        size={feature ? 18 : 16}
        style={feature ? { minHeight: 260 } : undefined}
        sizes="(max-width: 880px) 100vw, 560px"
        priority={priority}
      />
      <div
        style={
          feature
            ? { padding: "42px 44px", display: "flex", flexDirection: "column", justifyContent: "center" }
            : { padding: "26px 28px" }
        }
      >
        {meta}
        <h2
          style={{
            font: `700 ${feature ? 30 : 21}px/1.25 var(--ox-font-sans)`,
            letterSpacing: "-.015em",
            margin: "0 0 10px",
            color: "var(--ox-ink)",
          }}
        >
          {post.title}
        </h2>
        <p
          style={{
            font: `400 ${feature ? 15.5 : 14.5}px/1.6 var(--ox-font-sans)`,
            color: "var(--ox-text-muted)",
            margin: "0 0 18px",
            maxWidth: feature ? 440 : undefined,
          }}
        >
          {post.summary}
        </p>
        <span style={{ font: `600 ${feature ? 13 : 12.5}px var(--ox-font-mono)`, color: "var(--ox-accent)" }}>Read post →</span>
      </div>
    </Card>
  );
}
