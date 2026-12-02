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
