"use client";

import { useSyncExternalStore } from "react";

/** Live media query match. False on the server and during hydration. */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const FINE_POINTER = "(hover: hover) and (pointer: fine)";
export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export function useFinePointer() {
  return useMediaQuery(FINE_POINTER);
}

export function useReducedMotion() {
  return useMediaQuery(REDUCED_MOTION);
}

/** True while the tab is hidden. */
export function useDocumentHidden() {
  return useSyncExternalStore(
    (cb) => {
      document.addEventListener("visibilitychange", cb);
      return () => document.removeEventListener("visibilitychange", cb);
    },
    () => document.hidden,
    () => false,
  );
}

/** Previews are skipped on reduced motion and on Save-Data connections. */
export function usePreviewsAllowed() {
  const reduce = useReducedMotion();
  const saveData = useSyncExternalStore(
    () => () => {},
    () => Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData),
    () => true,
  );
  return !reduce && !saveData;
}

/**
 * True once the page has finished loading and the browser has had an idle moment.
 * Video embeds wait for this so they never compete with the LCP image for bandwidth.
 */
let afterLoad = false;
const afterLoadListeners = new Set<() => void>();
function markAfterLoad() {
  if (afterLoad) return;
  afterLoad = true;
  afterLoadListeners.forEach((l) => l());
}
function subscribeAfterLoad(cb: () => void) {
  afterLoadListeners.add(cb);
  if (!afterLoad) {
    const idle = () =>
      (window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 300)))(markAfterLoad, { timeout: 2500 });
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
  }
  return () => afterLoadListeners.delete(cb);
}
export function useAfterLoad() {
  return useSyncExternalStore(
    subscribeAfterLoad,
    () => afterLoad,
    () => false,
  );
}
