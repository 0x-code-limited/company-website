import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Button from "@/components/ox/Button";
import Card from "@/components/ox/Card";
import CTABanner from "@/components/ox/CTABanner";
import Eyebrow from "@/components/ox/Eyebrow";
import ProjectMedia from "@/components/ox/ProjectMedia";
import ProjectTags from "@/components/ox/ProjectTags";
import { getAdjacent, getProject, platformLabel, prjLabel, projects } from "@/lib/projects";

export function generateStaticParams() {
  return projects.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const project = getProject(id);
  if (!project) return {};
  return { title: project.title, description: project.lead };
}

const metaLabel = { font: "500 11px var(--ox-font-mono)", color: "var(--ox-text-faint)", marginBottom: 7 } as const;
const metaValue = { font: "600 15px var(--ox-font-sans)", color: "var(--ox-ink)" } as const;

function StoreLink({ href, kicker, name, icon }: { href: string; kicker: string; name: string; icon: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="ox-store-link"
      style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 14px", border: "1px solid var(--ox-line-2)", borderRadius: 9 }}
    >
      {icon}
      <div>
        <div style={{ font: "500 9px var(--ox-font-mono)", color: "var(--ox-text-faint)", lineHeight: 1 }}>{kicker}</div>
        <div style={{ font: "600 13px var(--ox-font-sans)", color: "var(--ox-ink)", lineHeight: 1.3 }}>{name}</div>
      </div>
    </a>
  );
}

const appleIcon = (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="currentColor" style={{ color: "var(--ox-ink)", flexShrink: 0 }} aria-hidden>
    <path d="M16.4 12.7c0-2 1.6-3 1.7-3-.9-1.4-2.4-1.5-2.9-1.6-1.2-.1-2.4.7-3 .7-.6 0-1.6-.7-2.6-.7-1.3 0-2.6.8-3.2 2-1.4 2.4-.4 6 1 8 .7 1 1.4 2 2.5 2 1 0 1.3-.6 2.5-.6s1.5.6 2.5.6c1 0 1.7-.9 2.4-1.9.7-1.1 1-2.1 1-2.2 0 0-1.9-.7-1.9-2.9zM14.5 6.8c.5-.7.9-1.6.8-2.6-.8 0-1.8.5-2.4 1.2-.5.6-.9 1.5-.8 2.5.9.1 1.8-.4 2.4-1.1z" />
  </svg>
);

const googlePlayIcon = (
  <svg width={20} height={20} viewBox="0 0 24 24" style={{ flexShrink: 0 }} aria-hidden>
    <path d="M3.6 2.3c-.2.2-.3.5-.3.9v17.6c0 .4.1.7.3.9l.1.1L13.5 12v-.2L3.7 2.2l-.1.1z" fill="#00d4ff" />
    <path d="M16.8 15.3 13.5 12v-.2l3.3-3.3.1.1 3.9 2.2c1.1.6 1.1 1.6 0 2.3l-3.9 2.2h-.1z" fill="#ffce00" />
    <path d="m16.9 15.2-3.4-3.4L3.6 21.7c.4.4 1 .4 1.6.1l11.7-6.6" fill="#ff3d44" />
    <path d="M16.9 8.6 5.2 2c-.6-.3-1.2-.3-1.6.1l9.9 9.7 3.4-3.2z" fill="#00f076" />
  </svg>
);

function StoreLinks({ appStore, googlePlay }: { appStore?: string; googlePlay?: string }) {
  return (
    <div style={{ padding: "22px 24px", borderTop: "1px solid var(--ox-line)", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ font: "500 11px var(--ox-font-mono)", color: "var(--ox-text-faint)" }}>GET THE APP</div>
      {appStore && <StoreLink href={appStore} kicker="DOWNLOAD ON" name="App Store" icon={appleIcon} />}
      {googlePlay && <StoreLink href={googlePlay} kicker="GET IT ON" name="Google Play" icon={googlePlayIcon} />}
    </div>
  );
}

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();

  const { prev, next, index } = getAdjacent(id);

  return (
    <main className="ox-container">
      {/* breadcrumb */}
      <div style={{ padding: "40px 0 0", display: "flex", alignItems: "center", gap: 10, font: "500 12px var(--ox-font-mono)", color: "var(--ox-text-faint)" }}>
        <Link href="/projects" className="ox-link-muted">
          projects
        </Link>
        <span>/</span>
        <span style={{ color: "var(--ox-accent)" }}>{project.id}</span>
      </div>

      {/* hero */}
      <section style={{ padding: "40px 0 56px", borderBottom: "1px solid var(--ox-line)" }}>
        <Eyebrow prefix="" style={{ marginBottom: 20 }}>
          {prjLabel(index)}
        </Eyebrow>
        <h1
          className="ox-h1"
          style={{ font: "700 64px/1.02 var(--ox-font-sans)", letterSpacing: "-.03em", margin: "0 0 20px", color: "var(--ox-ink)", maxWidth: 840 }}
        >
          {project.title}
        </h1>
        <p style={{ font: "400 20px/1.55 var(--ox-font-sans)", color: "var(--ox-text-muted)", maxWidth: 600, margin: "0 0 28px" }}>
          {project.lead}
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
          <ProjectTags tags={project.tags} />
          {project.href && (
            <Button href={project.href} external size="sm" arrow>
              Visit live site
            </Button>
          )}
        </div>
      </section>

      {/* main grid */}
      <div className="ox-detail">
        <div>
          <ProjectMedia
            initials={project.initials}
            image={project.images?.[0]}
            corners={4}
            inset={18}
            size={20}
            fontSize={80}
            style={{ height: 380, borderRadius: 16, border: "1px solid var(--ox-line)", overflow: "hidden", marginBottom: 48 }}
            sizes="(max-width: 880px) 100vw, 860px"
          />

          <div style={{ font: "500 13px var(--ox-font-mono)", color: "var(--ox-accent)", marginBottom: 18 }}>{"// overview"}</div>
          {project.overview.map((para, i) => (
            <p
              key={i}
              style={{
                font: `400 ${i === 0 ? "18px" : "16px"}/1.7 var(--ox-font-sans)`,
                color: i === 0 ? "var(--ox-ink-2)" : "var(--ox-text-muted)",
                margin: i === project.overview.length - 1 ? "0 0 48px" : "0 0 20px",
                maxWidth: 640,
              }}
            >
              {para}
            </p>
          ))}

          <div style={{ font: "500 13px var(--ox-font-mono)", color: "var(--ox-accent)", marginBottom: 22 }}>{"// what we built"}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 1, background: "var(--ox-line)", border: "1px solid var(--ox-line)", borderRadius: 12, overflow: "hidden" }}>
            {project.highlights.map((item, i) => (
              <div key={item} style={{ display: "flex", gap: 16, alignItems: "flex-start", padding: "20px 24px", background: "var(--ox-surface)" }}>
                <span style={{ font: "600 12px var(--ox-font-mono)", color: "var(--ox-accent)", marginTop: 2 }}>
                  0x0{i + 1}
                </span>
                <span style={{ font: "400 15.5px/1.55 var(--ox-font-sans)", color: "var(--ox-ink-2)" }}>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* meta sidebar */}
        <aside className="ox-detail-aside" style={{ border: "1px solid var(--ox-line)", borderRadius: 14, overflow: "hidden" }}>
          <div style={{ padding: "22px 24px", borderBottom: project.href ? "1px solid var(--ox-line)" : undefined }}>
            <div style={metaLabel}>PLATFORM</div>
            <div style={metaValue}>{platformLabel(project.platform)}</div>
          </div>
          {project.href && (
            <a
              href={project.href}
              target="_blank"
              rel="noopener noreferrer"
              className="ox-row-link"
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "22px 24px" }}
            >
              <div>
                <div style={metaLabel}>LIVE</div>
                <div style={{ font: "600 14px var(--ox-font-sans)", color: "var(--ox-accent)" }}>Visit site</div>
              </div>
              <span style={{ font: "600 16px var(--ox-font-mono)", color: "var(--ox-accent)" }}>→</span>
            </a>
          )}
          {(project.appStore || project.googlePlay) && (
            <StoreLinks appStore={project.appStore} googlePlay={project.googlePlay} />
          )}
        </aside>
      </div>

      {/* prev / next */}
      <div className="ox-prevnext" style={{ padding: "0 0 60px" }}>
        <Card href={`/projects/${prev.id}`} interactive radius={12} padded={false} style={{ padding: "24px 28px" }}>
          <div style={{ font: "500 11px var(--ox-font-mono)", color: "var(--ox-text-faint)", marginBottom: 8 }}>← previous</div>
          <div style={{ font: "600 18px var(--ox-font-sans)", color: "var(--ox-ink)" }}>{prev.title}</div>
        </Card>
        <Card href={`/projects/${next.id}`} interactive radius={12} padded={false} style={{ padding: "24px 28px", textAlign: "right" }}>
          <div style={{ font: "500 11px var(--ox-font-mono)", color: "var(--ox-text-faint)", marginBottom: 8 }}>next →</div>
          <div style={{ font: "600 18px var(--ox-font-sans)", color: "var(--ox-ink)" }}>{next.title}</div>
        </Card>
      </div>

      {/* cta */}
      <section style={{ padding: "0 0 96px" }}>
        <CTABanner layout="row" heading={`Want something like ${project.title}?`} actionLabel="Start a project" actionHref="/contact" />
      </section>
    </main>
  );
}
