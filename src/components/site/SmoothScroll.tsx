"use client";

import { useEffect } from "react";
import Lenis from "lenis";

let lenis: Lenis | null = null;

/** The page's Lenis instance, or null when smooth scroll is off (reduced motion, before mount). */
export function getLenis() {
  return lenis;
}

/** Locks or unlocks page scroll, with or without Lenis (used by the mobile menu). */
export function setScrollLocked(locked: boolean) {
  document.documentElement.style.overflow = locked ? "hidden" : "";
  if (locked) lenis?.stop();
  else lenis?.start();
}

/** Lenis smooth scroll for the whole page. Off under prefers-reduced-motion, and native on touch. */
export function SmoothScroll() {
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");

    const start = () => {
      if (mq.matches || lenis) return;
      lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.12 });
    };
    const stop = () => {
      lenis?.destroy();
      lenis = null;
    };
    const onChange = () => (mq.matches ? stop() : start());

    start();
    mq.addEventListener("change", onChange);
    return () => {
      mq.removeEventListener("change", onChange);
      stop();
    };
  }, []);

  return null;
}
