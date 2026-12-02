"use client";

/** GSAP is loaded on demand, client-side only, by the components that animate. */
export async function loadGsap() {
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
  gsap.registerPlugin(ScrollTrigger);
  return { gsap, ScrollTrigger };
}

export async function loadSplitText() {
  const [{ gsap, ScrollTrigger }, { SplitText }] = await Promise.all([loadGsap(), import("gsap/SplitText")]);
  gsap.registerPlugin(SplitText);
  return { gsap, ScrollTrigger, SplitText };
}
