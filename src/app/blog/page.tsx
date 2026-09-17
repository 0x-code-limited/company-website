import type { Metadata } from "next";
import CTABanner from "@/components/ox/CTABanner";
import Eyebrow from "@/components/ox/Eyebrow";
import PostCard from "@/components/ox/PostCard";
import { getFeaturedPost } from "@/lib/posts";

export const metadata: Metadata = {
  title: "Blog",
  description: "Product news, release notes, and engineering write-ups from the team at 0x Code Limited.",
};

export default function BlogPage() {
  const { featured, rest } = getFeaturedPost();

  return (
    <main className="ox-container">
      <section style={{ padding: "84px 0 50px", borderBottom: "1px solid var(--ox-line)" }}>
        <Eyebrow style={{ marginBottom: 22 }}>0x.blog</Eyebrow>
        <h1
          className="ox-h1"
          style={{ font: "700 60px/1.04 var(--ox-font-sans)", letterSpacing: "-.025em", margin: "0 0 22px", color: "var(--ox-ink)", maxWidth: 760 }}
        >
          Release notes from the build log.
        </h1>
        <p style={{ font: "400 17px/1.65 var(--ox-font-sans)", color: "var(--ox-text-muted)", maxWidth: 560, margin: 0 }}>
          New products, shipped features, and the occasional note on how we built them.
        </p>
      </section>

      <section style={{ padding: "24px 0 40px" }}>
        <div style={{ marginBottom: 24 }}>
          <PostCard post={featured} variant="feature" priority />
        </div>

        <div className="ox-grid-2">
          {rest.map((post) => (
            <PostCard key={post.slug} post={post} />
          ))}
        </div>
      </section>

      <section style={{ padding: "20px 0 96px" }}>
        <CTABanner layout="row" heading="Want to build something worth writing about?" actionLabel="Start a project" actionHref="/contact" />
      </section>
    </main>
  );
}
