"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PreviewVideo } from "@/components/video/PreviewVideo";
import { useFinePointer, useReducedMotion } from "@/hooks/useMedia";
import type { CardWork } from "@/lib/card";

/**
 * A 16:9 preview that follows the cursor (lerped) while an index row is hovered.
 * Fine pointers only: touch devices expand rows inline instead.
 */
export function FloatingPreview({ work }: { work: CardWork | null }) {
  const fine = useFinePointer();
  const reduce = useReducedMotion();
  const boxRef = useRef<HTMLDivElement>(null);
  // Keep showing the last work while fading out.
  const [shown, setShown] = useState<CardWork | null>(work);
  if (work && work !== shown) setShown(work);

  useEffect(() => {
    if (!fine) return;
    const el = boxRef.current;
    if (!el) return;
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let cx = x;
    let cy = y;
    let raf = 0;
    const k = reduce ? 1 : 0.14;

    const loop = () => {
      cx += (x - cx) * k;
      cy += (y - cy) * k;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      // Sit to the right of the cursor, flip left near the edge, stay inside the viewport.
      const left = cx + 32 + w > window.innerWidth - 16 ? cx - 32 - w : cx + 32;
      const top = Math.min(Math.max(cy - h / 2, 16), window.innerHeight - h - 16);
      el.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.2 ? requestAnimationFrame(loop) : 0;
    };
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!raf) raf = requestAnimationFrame(loop);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, [fine, reduce]);

  if (!fine || typeof document === "undefined") return null;

  return createPortal(
    <div ref={boxRef} aria-hidden className="pointer-events-none fixed top-0 left-0 z-40 w-[clamp(240px,26vw,440px)]">
      <div
        className={`transition-[opacity,scale] duration-300 ease-out ${work ? "scale-100 opacity-100" : "scale-90 opacity-0"}`}
      >
        {shown && (
          <PreviewVideo
            key={shown.slug}
            poster={shown.image}
            vimeoUrl={shown.vimeoUrl}
            src={shown.previewMp4}
            active={Boolean(work)}
            sizes="440px"
          />
        )}
      </div>
    </div>,
    document.body,
  );
}
