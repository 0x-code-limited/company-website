"use client";

import Image from "next/image";
import { useState } from "react";

/**
 * Project detail gallery: a large primary image over a horizontal thumbnail
 * strip. Clicking a thumbnail promotes it to the main view (active thumb gets
 * the amber border, the rest sit dimmed). The strip is hidden for single-image
 * projects, and the whole thing falls back to the gradient + initials tile when
 * a project ships no screenshots. Client component — it owns the active-index
 * state; hover/active styling lives in `.ox-gallery-thumb` in globals.css.
 */
export default function ProjectGallery({ images, initials }: { images?: string[]; initials: string }) {
  const [active, setActive] = useState(0);
  const shots = images ?? [];
  const activeSrc = shots[active];

  return (
    <div style={{ marginBottom: 48 }}>
      <div
        style={{
          position: "relative",
          height: 440,
          border: "1px solid var(--ox-line)",
          borderRadius: 16,
          overflow: "hidden",
          background: "linear-gradient(135deg,var(--ox-tile-1),var(--ox-tile-2))",
          display: "grid",
          placeItems: "center",
        }}
      >
        {activeSrc ? (
          <Image src={activeSrc} alt="" fill sizes="(max-width: 880px) 100vw, 860px" style={{ objectFit: "cover" }} priority />
        ) : (
          <span style={{ font: "700 80px var(--ox-font-sans)", color: "var(--ox-amber-faint)" }}>{initials}</span>
        )}
      </div>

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
    </div>
  );
}
