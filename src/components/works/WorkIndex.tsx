"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useFinePointer } from "@/hooks/useMedia";
import type { CardWork } from "@/lib/card";
import { FloatingPreview } from "./FloatingPreview";

type Props = {
  works: CardWork[];
  /** Show Agency and Production columns from md up (works pages). The home long-format list hides them. */
  columns?: boolean;
  headingLevel?: "h2" | "h3";
};

const credit = (w: CardWork, label: string) => w.credits.find((c) => c.label === label)?.value;

/**
 * Numbered index (PSP style). Desktop: hover shows a cursor-following preview and the row shifts right in sand.
 * Touch: tapping a row expands it inline with the thumbnail, credits and [ PLAY ].
 */
export function WorkIndex({ works, columns = true, headingLevel: H = "h2" }: Props) {
  const fine = useFinePointer();
  const [hovered, setHovered] = useState<CardWork | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const pad = Math.max(2, String(works.length).length);

  return (
    <>
      {columns && (
        <div
          aria-hidden
          className="label hidden grid-cols-[3.5rem_minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-6 border-b border-line pb-3 text-mute md:grid"
        >
          <span>No.</span>
          <span>Title</span>
          <span>Director</span>
          <span>Agency</span>
          <span>Production</span>
        </div>
      )}
      <ol className={columns ? "" : "border-t border-line"}>
        {works.map((w, i) => {
          const expanded = !fine && open === w.slug;
          const panelId = `idx-${w.slug}`;
          return (
            <li key={w.slug} data-reveal className={`border-b border-line ${i >= 12 ? "cv-auto-row" : ""}`}>
              <Link
                href={`/works/${w.slug}/`}
                data-cursor="play"
                onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(w)}
                onPointerLeave={() => setHovered((h) => (h === w ? null : h))}
                onFocus={() => fine && setHovered(w)}
                onBlur={() => setHovered(null)}
                onClick={(e) => {
                  if (fine) return;
                  // Touch: the first tap expands, the [ PLAY ] link inside opens the work.
                  e.preventDefault();
                  setOpen((o) => (o === w.slug ? null : w.slug));
                }}
                aria-expanded={fine ? undefined : expanded}
                aria-controls={fine ? undefined : panelId}
                className={`index-row group grid items-baseline gap-x-4 gap-y-1 py-4 md:gap-x-6 md:py-5 ${
                  columns
                    ? "grid-cols-[3rem_minmax(0,1fr)] md:grid-cols-[3.5rem_minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]"
                    : "grid-cols-[3rem_minmax(0,1fr)] md:grid-cols-[3.5rem_minmax(0,1fr)_auto]"
                }`}
              >
                <span className="label text-mute tabular-nums">[{String(i + 1).padStart(pad, "0")}]</span>
                <H
                  className={`index-row__title display text-balance ${columns ? "text-[clamp(1.75rem,6vw,2.75rem)]" : "text-[clamp(1.75rem,6vw,3.5rem)]"}`}
                >
                  {w.title}
                </H>
                <span className="label col-start-2 text-mute md:col-start-auto">{w.director}</span>
                {columns && (
                  <>
                    <span className="label hidden text-mute md:inline">{credit(w, "Agency")}</span>
                    <span className="label hidden text-mute md:inline">{credit(w, "Production")}</span>
                  </>
                )}
              </Link>
              {expanded && (
                <div id={panelId} className="index-expand grid gap-4 pb-6">
                  {w.image && (
                    <div className="relative aspect-video overflow-hidden bg-ink-2">
                      <Image src={w.image.src} alt={w.image.alt} fill sizes="100vw" className="object-cover" />
                    </div>
                  )}
                  <dl className="label grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
                    {w.credits.map((c) => (
                      <div key={c.label} className="contents">
                        <dt className="text-mute">{c.label}</dt>
                        <dd>{c.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <Link href={`/works/${w.slug}/`} className="bracket-link label self-start text-orange">
                    [ <span className="bracket-link__label">Play</span> ]
                  </Link>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <FloatingPreview work={hovered} />
    </>
  );
}
