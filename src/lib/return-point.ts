"use client";

/**
 * Remembers which list (and scroll position) a work page was opened from, so CLOSE returns there.
 * Browser Back restores scroll natively; this covers CLOSE, Esc and pages reached through NEXT.
 */
const RETURN = "ks:return";
const RESTORE = "ks:restore";

type Point = { path: string; y: number };

function read(key: string): Point | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Point) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: Point | null) {
  try {
    if (value) sessionStorage.setItem(key, JSON.stringify(value));
    else sessionStorage.removeItem(key);
  } catch {
    // Storage blocked: CLOSE falls back to the list for the work's type.
  }
}

export function saveReturnPoint() {
  write(RETURN, { path: location.pathname + location.search, y: Math.round(window.scrollY) });
}

export function getReturnPoint() {
  return read(RETURN);
}

/** Called by CLOSE right before navigating to the return path. */
export function requestRestore(point: Point) {
  write(RESTORE, point);
}

/** Called by list pages on mount: the scroll position to restore, if CLOSE asked for it. */
export function takeRestore(path: string) {
  const p = read(RESTORE);
  if (p && p.path === path) {
    write(RESTORE, null);
    return p.y;
  }
  // Browser Back/Forward: the browser restores scroll before the list has rendered, so it gets clamped
  // to the (shorter) work page. Restore the saved position once the list is in the DOM.
  const back = read(RETURN);
  if (back && back.path === path && performance.now() - lastPopState < 1500) return back.y;
  return null;
}

let lastPopState = -Infinity;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    lastPopState = performance.now();
  });
}

const AUTOPLAY = "ks:autoplay";

/** Auto-next: the next work page starts playing on arrival. */
export function requestAutoplay(slug: string) {
  try {
    sessionStorage.setItem(AUTOPLAY, slug);
  } catch {}
}

export function takeAutoplay(slug: string) {
  try {
    if (sessionStorage.getItem(AUTOPLAY) !== slug) return false;
    sessionStorage.removeItem(AUTOPLAY);
    return true;
  } catch {
    return false;
  }
}
