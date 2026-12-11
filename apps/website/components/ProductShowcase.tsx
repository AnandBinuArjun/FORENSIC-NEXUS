"use client";

import Link from "next/link";
import { useState } from "react";
import { SCREENSHOT_GALLERY } from "@/lib/site";

export function ProductShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = SCREENSHOT_GALLERY[activeIndex];

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      setActiveIndex((index + 1) % SCREENSHOT_GALLERY.length);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      setActiveIndex((index - 1 + SCREENSHOT_GALLERY.length) % SCREENSHOT_GALLERY.length);
    }
  };

  return (
    <div>
      <div className="tab-list" role="tablist" aria-label="ForensicNexus Studio views">
        {SCREENSHOT_GALLERY.map((item, idx) => {
          const selected = idx === activeIndex;
          return (
            <button
              key={item.id}
              id={`tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`panel-${item.id}`}
              className="tab-btn"
              onClick={() => setActiveIndex(idx)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
            >
              {item.tab}
            </button>
          );
        })}
      </div>

      <div
        id={`panel-${active.id}`}
        role="tabpanel"
        aria-labelledby={`tab-${active.id}`}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: "1rem",
            marginBottom: "1.25rem",
          }}
        >
          <div>
            <div style={{ marginBottom: "0.45rem" }}>
              <span className="badge badge-supported">{active.status}</span>
            </div>
            <h3
              style={{
                fontFamily: "var(--font-manrope), sans-serif",
                fontSize: "1.35rem",
                margin: "0 0 0.35rem 0",
              }}
            >
              {active.title}
            </h3>
            <p style={{ margin: 0, color: "var(--text-secondary)", maxWidth: "68ch" }}>
              {active.caption}
            </p>
          </div>
          <Link href={active.docHref} className="btn btn-secondary">
            Read Feature Guide →
          </Link>
        </div>

        <figure className="screenshot-showcase" style={{ margin: 0 }}>
          <div className="screenshot-chrome">
            <span className="chrome-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span>NEXUS — Evidence Intelligence Studio · {active.tab}</span>
            <span>Synthetic Lab Fixture</span>
          </div>
          <img
            src={active.file}
            alt={`${active.title} — genuine ForensicNexus application capture`}
            width={1440}
            height={900}
          />
        </figure>
      </div>
    </div>
  );
}
