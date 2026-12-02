"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { WorkImage } from "@/lib/types";
import { playableVimeoUrl } from "@/lib/video-source";

/**
 * Muted looping preview for cards. Only one preview plays at a time across the page.
 * Desktop (fine pointer): plays while `active` (hover/focus) is true.
 * Touch: the parent passes `active` when the card is closest to the screen centre.
 *
 * Two sources:
 * - `src`: an MP4 file (only with a Vimeo token). Lightest and fastest.
 * - `vimeoUrl`: DEFAULT. A Vimeo `background=1` embed (no UI, muted, loops) mounted only while active,
 *   faded in once it reports playing. Unmounted again 4s after deactivation to free memory.
 */
let stopCurrent: (() => void) | null = null;

function canPreview() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  return !reduce && !saveData;
}

function subscribeMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function subscribeVisibility(cb: () => void) {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
}

function vimeoBackgroundSrc(url: string) {
  const m = playableVimeoUrl(url).match(/vimeo\.com\/(\d+)(?:\/([0-9a-f]+))?/i);
  if (!m) return null;
  const params = new URLSearchParams({
    background: "1",
    muted: "1",
    loop: "1",
    autopause: "0",
    dnt: "1",
    quality: "540p",
  });
  if (m[2]) params.set("h", m[2]);
  return `https://player.vimeo.com/video/${m[1]}?${params}`;
}

export function PreviewVideo({
  src,
  vimeoUrl,
  poster,
  active,
  sizes = "(min-width: 768px) 50vw, 100vw",
  priority = false,
}: {
  src?: string;
  vimeoUrl?: string;
  poster: WorkImage | null;
  active: boolean;
  sizes?: string;
  priority?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  // False on the server and during hydration, so the markup always starts as poster only.
  const allowed = useSyncExternalStore(subscribeMotion, canPreview, () => false);
  const hidden = useSyncExternalStore(
    subscribeVisibility,
    () => document.hidden,
    () => false,
  );
  const [visible, setVisible] = useState(false);
  // Keeps the embed mounted for 4s after deactivation so a quick re-hover resumes instantly.
  const [linger, setLinger] = useState(false);
  const [prevActive, setPrevActive] = useState(active);
  if (active !== prevActive) {
    setPrevActive(active);
    if (!active) {
      setVisible(false);
      setLinger(true);
    }
  }
  const mountEmbed = allowed && !hidden && (active || linger);

  // File preview
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !allowed || !src) return;
    if (active) {
      stopCurrent?.();
      stopCurrent = () => {
        v.pause();
        setVisible(false);
      };
      v.play()
        .then(() => setVisible(true))
        .catch(() => setVisible(false));
    } else {
      v.pause();
    }
  }, [active, allowed, src]);

  // Vimeo background preview
  useEffect(() => {
    if (!allowed || src || !vimeoUrl || !active) return;
    stopCurrent?.();
    stopCurrent = () => setVisible(false);
  }, [active, allowed, src, vimeoUrl]);

  useEffect(() => {
    if (!linger || active) return;
    const t = window.setTimeout(() => setLinger(false), 4000);
    return () => window.clearTimeout(t);
  }, [linger, active]);

  // The background player posts "play"/"playProgress" messages; fade in when it actually plays.
  useEffect(() => {
    if (!mountEmbed) return;
    const onMsg = (e: MessageEvent) => {
      if (!String(e.origin).includes("vimeo.com")) return;
      const data = typeof e.data === "string" ? safeParse(e.data) : e.data;
      if (data?.event === "play" || data?.event === "playProgress" || data?.event === "timeupdate") {
        if (active) setVisible(true);
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [mountEmbed, active]);

  useEffect(() => {
    if (hidden) videoRef.current?.pause();
  }, [hidden]);

  const embedSrc = vimeoUrl ? vimeoBackgroundSrc(vimeoUrl) : null;

  return (
    <div className="relative aspect-video w-full overflow-hidden bg-ink-2">
      {poster && (
        <Image src={poster.src} alt={poster.alt} fill sizes={sizes} priority={priority} className="object-cover" />
      )}

      {allowed && src && (
        <video
          ref={videoRef}
          src={active ? src : undefined /* don't download until first activation */}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${visible ? "opacity-100" : "opacity-0"}`}
        />
      )}

      {allowed && !src && embedSrc && mountEmbed && (
        <iframe
          src={embedSrc}
          title=""
          aria-hidden
          tabIndex={-1}
          allow="autoplay; fullscreen"
          onLoad={() => {
            if (active) window.setTimeout(() => setVisible(true), 600);
          }}
          // Oversize slightly so letterboxing never shows, like object-fit: cover.
          className={`pointer-events-none absolute top-1/2 left-1/2 h-[110%] w-[110%] -translate-x-1/2 -translate-y-1/2 border-0 transition-opacity duration-500 ${visible ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </div>
  );
}

function safeParse(s: string): { event?: string } | null {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
