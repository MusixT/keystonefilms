"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PreviewVideo } from "@/components/video/PreviewVideo";
import { useAfterLoad, useDocumentHidden, useReducedMotion } from "@/hooks/useMedia";
import type { CardWork } from "@/lib/card";
import { loadGsap } from "@/lib/gsap";

const SLIDE_MS = 6000;

/**
 * Keystone window hero. The showreel (latest works, cycling every 6s) starts clipped to the keystone
 * trapezoid and opens to full bleed over the first 60vh of scroll (GSAP ScrollTrigger scrub on a CSS
 * variable that drives clip-path). Reduced motion: full bleed from the start, slides crossfade.
 */
export function HeroReel({ slides }: { slides: CardWork[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const hidden = useDocumentHidden();
  const loaded = useAfterLoad();
  const [index, setIndex] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [inView, setInView] = useState(true);
  const n = slides.length;
  const playing = inView && !hidden;

  const go = (i: number) => {
    setPrev(index);
    setIndex(((i % n) + n) % n);
  };

  // Advance every 6s while the hero is on screen and the tab is visible.
  useEffect(() => {
    if (!playing || n < 2) return;
    const t = window.setTimeout(() => {
      setPrev(index);
      setIndex((index + 1) % n);
    }, SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [index, playing, n]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Scroll scrub: --p goes 0 to 1 over the first 60vh.
  useEffect(() => {
    const win = windowRef.current;
    const section = sectionRef.current;
    // GSAP loads after the page has (the hero starts at --p: 0, so nothing changes until then).
    if (!win || !section || reduce || !loaded) return;
    let kill = () => {};
    let cancelled = false;
    void loadGsap().then(({ gsap }) => {
      if (cancelled) return;
      const tween = gsap.fromTo(
        win,
        { "--p": 0 },
        {
          "--p": 1,
          ease: "none",
          scrollTrigger: { trigger: section, start: "top top", end: () => `+=${window.innerHeight * 0.6}`, scrub: 0.4 },
        },
      );
      kill = () => {
        tween.scrollTrigger?.kill();
        tween.kill();
        win.style.removeProperty("--p");
      };
    });
    return () => {
      cancelled = true;
      kill();
    };
  }, [reduce, loaded]);

  const current = slides[index];
  // Mount only the slides that can be seen: current, the one fading out, and the next (poster preload).
  const mounted = new Set([index, (index + 1) % n, ...(prev !== null ? [prev] : [])]);

  return (
    <section ref={sectionRef} data-hero aria-label="Showreel" className="hero relative h-svh motion-safe:h-[160svh]">
      <div className="sticky top-0 h-svh overflow-hidden">
        <div ref={windowRef} className="hero-window absolute inset-0 bg-ink-2">
          {slides.map((s, i) =>
            mounted.has(i) ? (
              <div
                key={s.slug}
                aria-hidden={i !== index}
                className={`absolute inset-0 transition-opacity duration-700 ease-out ${i === index ? "opacity-100" : "opacity-0"}`}
              >
                <PreviewVideo
                  fill
                  poster={s.image}
                  vimeoUrl={s.vimeoUrl}
                  src={s.previewMp4}
                  active={i === index && playing}
                  priority={i === 0}
                  sizes="100vw"
                />
              </div>
            ) : null,
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-ink/30" />
        </div>

        {/* The whole stage opens the current work */}
        <Link
          href={`/works/${current.slug}/`}
          transitionTypes={["nav-forward"]}
          data-cursor="play"
          className="group absolute inset-0 z-10 flex flex-col justify-end px-4 pb-24 md:px-8 md:pb-28"
        >
          <span key={current.slug} className="hero-title block">
            <span className="display block max-w-[18ch] text-[clamp(2.25rem,9vw,6.5rem)] text-balance transition-colors group-hover:text-sand">
              {current.title}
            </span>
            {current.director && <span className="label mt-3 block text-paper/80">{current.director}</span>}
          </span>
        </Link>

        {/* Counter and progress: buttons jump to a slide (touch and keyboard friendly) */}
        <div className="absolute inset-x-4 bottom-6 z-20 flex items-center gap-4 md:inset-x-8 md:bottom-8">
          <span className="label text-paper tabular-nums" aria-live="polite">
            {String(index + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
          </span>
          <ol className="flex flex-1 gap-1.5 md:max-w-md">
            {slides.map((s, i) => (
              <li key={s.slug} className="flex-1">
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Show ${s.title}`}
                  aria-current={i === index ? "true" : undefined}
                  className="group/bar block w-full py-3"
                >
                  <span className="block h-[2px] overflow-hidden bg-paper/25 transition-colors group-hover/bar:bg-paper/50">
                    <span
                      key={i === index ? `${index}-${playing}` : undefined}
                      className={`block h-full origin-left bg-orange ${
                        i < index ? "scale-x-100" : i === index ? (playing ? "hero-bar" : "scale-x-0") : "scale-x-0"
                      } ${i === index && reduce ? "scale-x-100" : ""}`}
                      style={{ animationDuration: `${SLIDE_MS}ms` }}
                    />
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
