"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { getLenis } from "@/components/site/SmoothScroll";
import { saveReturnPoint, takeRestore } from "@/lib/return-point";

/**
 * List pages: remember the scroll position when a work is opened, restore it when CLOSE comes back,
 * and reveal items as they scroll in. Renders nothing.
 */
export function ListBehaviour() {
  const pathname = usePathname();
  const search = useSearchParams().toString();

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href^="/works/"]');
      if (a && a.getAttribute("href") !== "/works/") saveReturnPoint();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    const y = takeRestore(pathname + (search ? `?${search}` : ""));
    if (y === null) return;
    requestAnimationFrame(() => {
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
    });
  }, [pathname, search]);

  // Reveal on scroll. Content is visible without JS; `reveal-ready` opts the page into the animation.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    const items = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-revealed])"));
    const io = new IntersectionObserver(
      (entries) => {
        let i = 0;
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          el.style.transitionDelay = `${Math.min(i++, 4) * 60}ms`;
          el.dataset.revealed = "";
          io.unobserve(el);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    // Anything already on screen is shown straight away, without animating.
    for (const el of items) {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) el.dataset.revealed = "";
      else io.observe(el);
    }
    root.classList.add("reveal-ready");
    // Keyboard users: an item that receives focus appears at once, never focused while transparent.
    const onFocus = (e: FocusEvent) => {
      const item = (e.target as Element | null)?.closest?.<HTMLElement>("[data-reveal]:not([data-revealed])");
      if (!item) return;
      item.style.transition = "none";
      item.dataset.revealed = "";
      io.unobserve(item);
    };
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("focusin", onFocus);
      io.disconnect();
      root.classList.remove("reveal-ready");
    };
  }, [pathname, search]);

  return null;
}
