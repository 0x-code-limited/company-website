"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Project detail gallery: a large primary image over a horizontal thumbnail
 * strip. Clicking a thumbnail promotes it to the main view (active thumb gets
 * the amber border, the rest sit dimmed). Clicking the main image opens a
 * full-size lightbox over a dark backdrop with prev/next controls and keyboard
 * navigation (←/→ to page, Esc to close). The strip is hidden for single-image
 * projects, and the whole thing falls back to the gradient + initials tile when
 * a project ships no screenshots. Client component — it owns the active-index
 * and lightbox state; hover/active styling lives in `.ox-gallery-*` and
 * `.ox-lightbox-*` in globals.css.
 */
export default function ProjectGallery({ images, initials }: { images?: string[]; initials: string }) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const shots = images ?? [];
  const activeSrc = shots[active];

  const step = useCallback(
    (dir: 1 | -1) => setActive((i) => (i + dir + shots.length) % shots.length),
    [shots.length],
  );

  // Lock body scroll and wire up keyboard nav while the lightbox is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, step]);

  return (
    <div style={{ marginBottom: 48 }}>
      <button
        type="button"
        onClick={activeSrc ? () => setOpen(true) : undefined}
        aria-label={activeSrc ? "Open screenshot full size" : undefined}
        disabled={!activeSrc}
        className="ox-gallery-main"
        style={{
          position: "relative",
          display: "grid",
          placeItems: "center",
          width: "100%",
          height: 440,
          padding: 0,
          border: "1px solid var(--ox-line)",
          borderRadius: 16,
          overflow: "hidden",
          background: "linear-gradient(135deg,var(--ox-tile-1),var(--ox-tile-2))",
          cursor: activeSrc ? "zoom-in" : "default",
        }}
      >
        {activeSrc ? (
          <Image src={activeSrc} alt="" fill sizes="(max-width: 880px) 100vw, 860px" style={{ objectFit: "cover" }} priority />
        ) : (
          <span style={{ font: "700 80px var(--ox-font-sans)", color: "var(--ox-amber-faint)" }}>{initials}</span>
        )}
      </button>

      {shots.length > 1 && (
        <div style={{ display: "flex", gap: 10, marginTop: 12, overflowX: "auto", padding: "2px 0 6px", maxWidth: "100%" }}>
          {shots.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`View screenshot ${i + 1}`}
              aria-current={i === active}
              data-active={i === active}
              className="ox-gallery-thumb"
            >
              <span style={{ position: "relative", display: "block", width: 118, height: 80 }}>
                <Image src={src} alt="" fill sizes="118px" style={{ objectFit: "cover" }} />
              </span>
            </button>
          ))}
        </div>
      )}

      {open && activeSrc && createPortal(
        <div className="ox-lightbox" role="dialog" aria-modal="true" aria-label="Screenshot viewer">
          <button type="button" className="ox-lightbox-backdrop" aria-label="Close" onClick={() => setOpen(false)} />

          <button type="button" className="ox-lightbox-close" aria-label="Close" onClick={() => setOpen(false)}>
            ✕
          </button>

          {shots.length > 1 && (
            <button
              type="button"
              className="ox-lightbox-nav ox-lightbox-prev"
              aria-label="Previous screenshot"
              onClick={() => step(-1)}
            >
              ‹
            </button>
          )}

          <div className="ox-lightbox-stage">
            <Image
              src={activeSrc}
              alt=""
              width={1600}
              height={1000}
              sizes="100vw"
              style={{ width: "auto", height: "auto", maxWidth: "92vw", maxHeight: "88vh", objectFit: "contain" }}
            />
            {shots.length > 1 && (
              <div className="ox-lightbox-count">
                {active + 1} / {shots.length}
              </div>
            )}
          </div>

          {shots.length > 1 && (
            <button
              type="button"
              className="ox-lightbox-nav ox-lightbox-next"
              aria-label="Next screenshot"
              onClick={() => step(1)}
            >
              ›
            </button>
          )}
        </div>,
        document.body,
      )}
    </div>
  );
}
