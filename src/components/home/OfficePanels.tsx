"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { BracketLink } from "@/components/BracketLink";
import { OfficeTime } from "@/components/OfficeClocks";
import type { Office } from "@/content/offices";
import { useFinePointer, usePreviewsAllowed } from "@/hooks/useMedia";

/**
 * The four office reels as vertical panels. Desktop: a flex row, the hovered or focused panel grows to 2x
 * and plays its reel. Mobile: a horizontal snap carousel, the panel in view plays.
 * Reels are large self-hosted MP4s: posters first, a reel loads only when its panel becomes active.
 */
export function OfficePanels({ offices }: { offices: Office[] }) {
  const fine = useFinePointer();
  const allowed = usePreviewsAllowed();
  const trackRef = useRef<HTMLUListElement>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [snapped, setSnapped] = useState<string | null>(null);
  const [sectionInView, setSectionInView] = useState(false);
  const active = fine ? hovered : sectionInView ? snapped : null;

  // Mobile: which panel is snapped in view. Desktop: is the section on screen at all.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const section = new IntersectionObserver(([e]) => setSectionInView(e.isIntersecting), { threshold: 0.4 });
    section.observe(track);
    const panels = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setSnapped((e.target as HTMLElement).dataset.id ?? null);
      },
      { root: track, threshold: 0.6 },
    );
    track.querySelectorAll("[data-id]").forEach((el) => panels.observe(el));
    return () => {
      section.disconnect();
      panels.disconnect();
    };
  }, []);

  return (
    <ul
      ref={trackRef}
      className="flex snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto overscroll-x-contain px-4 md:h-[78svh] md:snap-none md:gap-2 md:overflow-visible md:px-8 [&::-webkit-scrollbar]:hidden"
      onPointerLeave={() => setHovered(null)}
    >
      {offices.map((o) => (
        <Panel
          key={o.id}
          office={o}
          active={active === o.id}
          grow={fine && hovered === o.id}
          playable={allowed}
          onActivate={() => setHovered(o.id)}
        />
      ))}
    </ul>
  );
}

function Panel({
  office: o,
  active,
  grow,
  playable,
  onActivate,
}: {
  office: Office;
  active: boolean;
  grow: boolean;
  playable: boolean;
  onActivate: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const shouldPlay = active && playable;
  if (shouldPlay && !loaded) setLoaded(true);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (shouldPlay) void v.play().catch(() => {});
    else v.pause();
  }, [shouldPlay, loaded]);

  return (
    <li
      data-id={o.id}
      onPointerEnter={(e) => e.pointerType === "mouse" && onActivate()}
      onFocus={onActivate}
      className={`office-panel relative h-[72svh] max-h-[640px] w-[calc(100vw-3rem)] shrink-0 snap-center overflow-hidden bg-ink-2 md:h-full md:max-h-none md:w-auto md:min-w-0 md:shrink ${grow ? "md:flex-[2]" : "md:flex-1"}`}
    >
      <Image src={o.reelPoster} alt="" fill sizes="(min-width: 768px) 40vw, 90vw" className="object-cover" />
      {playable && loaded && (
        <video
          ref={videoRef}
          src={o.reel}
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${playing ? "opacity-100" : "opacity-0"}`}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/20 to-ink/40" />

      <div className="relative flex h-full flex-col justify-between p-5 md:p-6">
        <p className="label flex items-center justify-between gap-3">
          <span className="text-mute">{o.city}</span>
          <OfficeTime timeZone={o.timeZone} className="text-paper" />
        </p>
        <div>
          <h3 className="display text-[clamp(3rem,13vw,4.5rem)] md:text-[clamp(2.5rem,4.2vw,5rem)]">{o.country}</h3>
          <address className="label mt-3 text-paper/80 normal-case not-italic">
            {o.addressLines.map((l) => (
              <span key={l} className="block">
                {l}
              </span>
            ))}
          </address>
          <BracketLink href={`/contact-us/#${o.id}`} className="mt-5">
            Contact
          </BracketLink>
        </div>
      </div>
    </li>
  );
}
