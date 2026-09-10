import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Card from "@/components/ox/Card";
import CTABanner from "@/components/ox/CTABanner";
import Eyebrow from "@/components/ox/Eyebrow";
import PostBody from "@/components/ox/PostBody";
import Tag from "@/components/ox/Tag";
import { formatDate, getAdjacentPosts, getPost, logLabel, posts, readingTime } from "@/lib/posts";
import { getProject } from "@/lib/projects";

/** Every post is prerendered at build time; unknown slugs 404 without a render. */
export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.summary,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.summary,
      publishedTime: post.date,
      url: `/blog/${post.slug}`,
      images: post.cover ? [post.cover] : undefined,
    },
  };
}

const metaLabel = { font: "500 11px var(--ox-font-mono)", color: "var(--ox-text-faint)", marginBottom: 7 } as const;
const metaValue = { font: "600 15px var(--ox-font-sans)", color: "var(--ox-ink)" } as const;

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const { newer, older, index } = getAdjacentPosts(slug);
  const project = post.project ? getProject(post.project) : undefined;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.summary,
    datePublished: post.date,
    author: { "@type": "Organization", name: post.author ?? "0x Code" },
    publisher: { "@type": "Organization", name: "0x Code Limited" },
    mainEntityOfPage: `https://www.0x.company/blog/${post.slug}`,
    ...(post.cover ? { image: [`https://www.0x.company${post.cover}`] } : null),
  };

  return (
    <main className="ox-container">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* breadcrumb */}
      <div style={{ padding: "40px 0 0", display: "flex", alignItems: "center", gap: 10, font: "500 12px var(--ox-font-mono)", color: "var(--ox-text-faint)" }}>
        <Link href="/blog" className="ox-link-muted">
          blog
        </Link>
        <span>/</span>
        <span style={{ color: "var(--ox-accent)" }}>{post.slug}</span>
      </div>

      {/* hero */}
      <section style={{ padding: "40px 0 48px", borderBottom: "1px solid var(--ox-line)" }}>
        <Eyebrow prefix="" style={{ marginBottom: 20 }}>
          {logLabel(index)}
        </Eyebrow>
        <h1
          className="ox-h1"
          style={{ font: "700 56px/1.06 var(--ox-font-sans)", letterSpacing: "-.03em", margin: "0 0 20px", color: "var(--ox-ink)", maxWidth: 840 }}
        >
          {post.title}
        </h1>
        <p style={{ font: "400 20px/1.55 var(--ox-font-sans)", color: "var(--ox-text-muted)", maxWidth: 620, margin: "0 0 28px" }}>
          {post.lead}
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <Tag>{post.category}</Tag>
          {post.tags?.map((t) => (
            <Tag key={t} tone="muted">
              {t}
            </Tag>
          ))}
          <span style={{ font: "500 12px var(--ox-font-mono)", color: "var(--ox-text-faint)", marginLeft: 6 }}>
            {formatDate(post.date)} · {readingTime(post)}
          </span>
        </div>
      </section>

      {/* main grid */}
      <div className="ox-post">
        <article>
          {post.cover && (
            <div style={{ border: "1px solid var(--ox-line)", borderRadius: 14, overflow: "hidden", background: "var(--ox-inset)", marginBottom: 40, lineHeight: 0 }}>
              <Image
                src={post.cover}
                alt=""
                width={1600}
                height={900}
                priority
                sizes="(max-width: 880px) 100vw, 820px"
                style={{ width: "100%", height: "auto" }}
              />
            </div>
          )}
          <PostBody blocks={post.body} />
        </article>

        {/* meta sidebar */}
        <aside className="ox-post-aside" style={{ border: "1px solid var(--ox-line)", borderRadius: 14, overflow: "hidden" }}>
          <div style={{ padding: "22px 24px", borderBottom: "1px solid var(--ox-line)" }}>
            <div style={metaLabel}>PUBLISHED</div>
            <div style={metaValue}>{formatDate(post.date)}</div>
          </div>
          <div style={{ padding: "22px 24px", borderBottom: "1px solid var(--ox-line)" }}>
            <div style={metaLabel}>CATEGORY</div>
            <div style={metaValue}>{post.category}</div>
          </div>
          <div style={{ padding: "22px 24px", borderBottom: project ? "1px solid var(--ox-line)" : undefined }}>
            <div style={metaLabel}>WRITTEN BY</div>
            <div style={metaValue}>{post.author ?? "0x Code"}</div>
          </div>
          {project && (
            <Link
              href={`/projects/${project.id}`}
              className="ox-row-link"
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "22px 24px" }}
            >
              <div>
                <div style={metaLabel}>PROJECT</div>
                <div style={{ font: "600 14px var(--ox-font-sans)", color: "var(--ox-accent)" }}>{project.title}</div>
              </div>
              <span style={{ font: "600 16px var(--ox-font-mono)", color: "var(--ox-accent)" }}>→</span>
            </Link>
          )}
        </aside>
      </div>

      {/* newer / older */}
      {(newer || older) && (
        <div className="ox-prevnext" style={{ padding: "0 0 60px" }}>
          {newer ? (
            <Card href={`/blog/${newer.slug}`} interactive radius={12} padded={false} style={{ padding: "24px 28px" }}>
              <div style={{ font: "500 11px var(--ox-font-mono)", color: "var(--ox-text-faint)", marginBottom: 8 }}>← newer</div>
              <div style={{ font: "600 18px var(--ox-font-sans)", color: "var(--ox-ink)" }}>{newer.title}</div>
            </Card>
          ) : (
            <div />
          )}
          {older && (
            <Card href={`/blog/${older.slug}`} interactive radius={12} padded={false} style={{ padding: "24px 28px", textAlign: "right" }}>
              <div style={{ font: "500 11px var(--ox-font-mono)", color: "var(--ox-text-faint)", marginBottom: 8 }}>older →</div>
              <div style={{ font: "600 18px var(--ox-font-sans)", color: "var(--ox-ink)" }}>{older.title}</div>
            </Card>
          )}
        </div>
      )}

      {/* cta */}
      <section style={{ padding: "0 0 96px" }}>
        <CTABanner layout="row" heading="Have a project in mind?" actionLabel="Start a project" actionHref="/contact" />
      </section>
    </main>
  );
}
