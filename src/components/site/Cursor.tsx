"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

type Mode = "default" | "link" | "play";

const FINE = "(hover: hover) and (pointer: fine)";

function subscribeFine(cb: () => void) {
  const mq = window.matchMedia(FINE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/**
 * Custom cursor for fine pointers only. A small dot that grows over links and becomes an
 * orange keystone-outlined `[ PLAY ]` pill over anything marked `data-cursor="play"`.
 * Touch devices never mount it, and the native cursor comes back if the pointer leaves the window.
 */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const enabled = useSyncExternalStore(
    subscribeFine,
    () => window.matchMedia(FINE).matches,
    () => false,
  );
  const [mode, setMode] = useState<Mode>("default");
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.documentElement.classList.add("has-cursor");

    let x = -100;
    let y = -100;
    let cx = x;
    let cy = y;
    let raf = 0;

    const loop = () => {
      const k = reduce ? 1 : 0.25;
      cx += (x - cx) * k;
      cy += (y - cy) * k;
      el.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.1 ? requestAnimationFrame(loop) : 0;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      setShown(true);
      if (!raf) raf = requestAnimationFrame(loop);
      const t = e.target as Element | null;
      const next: Mode = t?.closest('[data-cursor="play"]')
        ? "play"
        : t?.closest("a, button, [role='button'], label, summary")
          ? "link"
          : "default";
      setMode(next);
    };
    const onLeave = () => setShown(false);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.documentElement.classList.remove("has-cursor");
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={ref}
      aria-hidden
      data-mode={mode}
      className={`cursor pointer-events-none fixed top-0 left-0 z-[100] transition-opacity duration-200 ${shown ? "opacity-100" : "opacity-0"}`}
    >
      <div className="cursor__dot" />
      <div className="cursor__play label">
        <svg viewBox="0 0 100 36" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <path
            d="M1 1H99L88 35H12Z"
            fill="rgb(14 14 14 / 0.55)"
            stroke="currentColor"
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span className="relative">[ Play ]</span>
      </div>
    </div>
  );
}
