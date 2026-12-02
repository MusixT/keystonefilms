"use client";

import { useEffect, useRef } from "react";
import { loadSplitText } from "@/lib/gsap";

/** The two existing intro sentences, large, revealed line by line on scroll (GSAP SplitText, masked lines). */
export function IntroStatement({ paragraphs }: { paragraphs: string[] }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let revert = () => {};
    let cancelled = false;
    // GSAP and SplitText load only when the statement approaches the viewport.
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        void loadSplitText().then(({ gsap, SplitText }) => {
          if (cancelled) return;
          const splits = Array.from(el.querySelectorAll("p")).map((p) =>
            SplitText.create(p, {
              type: "lines",
              mask: "lines",
              autoSplit: true,
              // The lines stay real text; no aria-label on <p> (prohibited there).
              aria: "none",
              onSplit: (self) =>
                gsap.from(self.lines, {
                  yPercent: 110,
                  duration: 0.7,
                  ease: "power3.out",
                  stagger: 0.08,
                  scrollTrigger: { trigger: p, start: "top 85%", once: true },
                }),
            }),
          );
          revert = () => splits.forEach((s) => s.revert());
        });
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      revert();
    };
  }, []);

  return (
    <div ref={ref} className="flex max-w-[60rem] flex-col gap-8 md:gap-10">
      {paragraphs.map((p) => (
        <p key={p} className="text-[clamp(1.5rem,3.2vw,2.5rem)] leading-[1.18] tracking-[-0.01em] text-balance">
          {p}
        </p>
      ))}
    </div>
  );
}
