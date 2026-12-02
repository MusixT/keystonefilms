"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Touch devices have no hover, so the item nearest the viewport centre becomes `active` instead.
 * IntersectionObserver watches a band around the centre of the screen (cheap, no scroll handlers);
 * when several items touch the band, the one whose middle is closest to the centre wins.
 *
 * Usage: const { activeId, register } = useCenteredItem(enabled); <div ref={register("slug")} />
 */
export function useCenteredItem(enabled: boolean, band = 0.3) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const nodes = useRef(new Map<string, Element>());
  const ids = useRef(new WeakMap<Element, string>());
  const inBand = useRef(new Set<string>());
  const io = useRef<IntersectionObserver | null>(null);

  const pick = useCallback(() => {
    const mid = window.innerHeight / 2;
    let best: string | null = null;
    let bestDist = Infinity;
    for (const id of inBand.current) {
      const r = nodes.current.get(id)?.getBoundingClientRect();
      if (!r) continue;
      const d = Math.abs(r.top + r.height / 2 - mid);
      if (d < bestDist) {
        bestDist = d;
        best = id;
      }
    }
    setActiveId(best);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const margin = `${-((1 - band) / 2) * 100}% 0px`;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = ids.current.get(e.target);
          if (!id) continue;
          if (e.isIntersecting) inBand.current.add(id);
          else inBand.current.delete(id);
        }
        pick();
      },
      { rootMargin: margin },
    );
    io.current = observer;
    nodes.current.forEach((el) => observer.observe(el));
    const band_ = inBand.current;
    return () => {
      observer.disconnect();
      io.current = null;
      band_.clear();
      setActiveId(null);
    };
  }, [enabled, band, pick]);

  const register = useCallback(
    (id: string) => (el: Element | null) => {
      const prev = nodes.current.get(id);
      if (prev && prev !== el) {
        io.current?.unobserve(prev);
        nodes.current.delete(id);
        inBand.current.delete(id);
      }
      if (el) {
        nodes.current.set(id, el);
        ids.current.set(el, id);
        io.current?.observe(el);
      }
    },
    [],
  );

  return { activeId: enabled ? activeId : null, register };
}
