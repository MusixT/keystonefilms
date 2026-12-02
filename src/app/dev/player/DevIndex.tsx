"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { FloatingPreview } from "@/components/works/FloatingPreview";
import { useFinePointer } from "@/hooks/useMedia";
import type { CardWork } from "@/lib/card";

/** Test harness for FloatingPreview (desktop) and inline expand (touch). The real index comes in Phase 4. */
export function DevIndex({ works }: { works: CardWork[] }) {
  const fine = useFinePointer();
  const [hovered, setHovered] = useState<CardWork | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  return (
    <>
      <ol className="border-t border-line">
        {works.map((w, i) => (
          <li key={w.slug} className="border-b border-line">
            <Link
              href={`/works/${w.slug}/`}
              data-cursor="play"
              onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(w)}
              onPointerLeave={() => setHovered((h) => (h === w ? null : h))}
              onFocus={() => fine && setHovered(w)}
              onBlur={() => setHovered(null)}
              onClick={(e) => {
                if (fine) return;
                e.preventDefault();
                setOpen((o) => (o === w.slug ? null : w.slug));
              }}
              aria-expanded={fine ? undefined : open === w.slug}
              className="group flex items-baseline gap-4 py-4 transition-[translate,color] duration-300 hover:translate-x-3 hover:text-sand"
            >
              <span className="label text-mute">[{String(i + 1).padStart(2, "0")}]</span>
              <span className="display text-3xl md:text-5xl">{w.title}</span>
              {w.director && <span className="label ml-auto hidden text-mute md:inline">{w.director}</span>}
            </Link>
            {!fine && open === w.slug && (
              <div className="grid gap-3 pb-5">
                {w.image && (
                  <div className="relative aspect-video">
                    <Image src={w.image.src} alt={w.image.alt} fill sizes="100vw" className="object-cover" />
                  </div>
                )}
                <dl className="label grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                  {w.credits.map((c) => (
                    <div key={c.label} className="contents">
                      <dt className="text-mute">{c.label}</dt>
                      <dd>{c.value}</dd>
                    </div>
                  ))}
                </dl>
                <Link href={`/works/${w.slug}/`} className="label text-orange">
                  [ Play ]
                </Link>
              </div>
            )}
          </li>
        ))}
      </ol>
      <FloatingPreview work={hovered} />
    </>
  );
}
