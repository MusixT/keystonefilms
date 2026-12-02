"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { WorkImage } from "@/lib/types";
import { playableVimeoUrl } from "@/lib/video-source";
import { useAfterLoad, useDocumentHidden, usePreviewsAllowed } from "@/hooks/useMedia";

/**
 * Muted looping preview for cards. Only one preview plays (and only one embed is mounted) at a time.
 * The parent decides `active`: hover/focus on fine pointers, closest-to-centre on touch.
 *
 * Two sources:
 * - `vimeoUrl`: DEFAULT. A Vimeo `background=1` embed (no UI, muted, loops) mounted only while active.
 *   The poster stays on top until the player reports real playback, so it never flashes black.
 *   It stays mounted for 4s after deactivation so a quick re-hover resumes instantly.
 * - `src`: an MP4 file (only with a Vimeo token). Lightest and fastest.
 */
let stopCurrent: (() => void) | null = null;

function claim(stop: () => void) {
  if (stopCurrent !== stop) stopCurrent?.();
  stopCurrent = stop;
}

function vimeoBackgroundSrc(url: string) {
  const m = playableVimeoUrl(url).match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([0-9a-f]+))?/i);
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
  fill = false,
  className = "",
}: {
  src?: string;
  vimeoUrl?: string;
  poster: WorkImage | null;
  active: boolean;
  sizes?: string;
  priority?: boolean;
  /** Fill a full-viewport parent instead of a 16:9 box (home hero). */
  fill?: boolean;
  className?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const stopRef = useRef<() => void>(() => {});
  const ready = useAfterLoad();
  const allowed = usePreviewsAllowed() && ready;
  const hidden = useDocumentHidden();
  const [inView, setInView] = useState(false);
  const [visible, setVisible] = useState(false);
  const [linger, setLinger] = useState(false);

  const on = allowed && active && inView && !hidden;
  const [prevOn, setPrevOn] = useState(on);
  if (on !== prevOn) {
    setPrevOn(on);
    // Re-activation keeps a lingering embed mounted (it never stopped playing), so it shows instantly.
    setLinger(!on && !hidden && inView);
    if (!on) setVisible(false);
  }

  const embedSrc = !src && vimeoUrl ? vimeoBackgroundSrc(vimeoUrl) : null;
  const mountEmbed = Boolean(embedSrc) && allowed && !hidden && (on || linger);

  // Stop when scrolled out of view.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Another preview starting stops and unmounts this one.
  useEffect(() => {
    stopRef.current = () => {
      videoRef.current?.pause();
      setVisible(false);
      setLinger(false);
    };
  }, []);

  useEffect(() => {
    if (!on) {
      videoRef.current?.pause();
      return;
    }
    claim(stopRef.current);
    const v = videoRef.current;
    if (src && v) {
      v.play()
        .then(() => setVisible(true))
        .catch(() => setVisible(false));
    }
  }, [on, src]);

  useEffect(() => {
    if (!linger || on) return;
    const t = window.setTimeout(() => setLinger(false), 4000);
    return () => window.clearTimeout(t);
  }, [linger, on]);

  useEffect(
    () => () => {
      if (stopCurrent === stopRef.current) stopCurrent = null;
    },
    [],
  );

  // Vimeo postMessage API: subscribe to timeupdate once ready, fade in on the first real frame.
  useEffect(() => {
    if (!mountEmbed) return;
    const onMsg = (e: MessageEvent) => {
      const frame = iframeRef.current;
      if (!frame || e.source !== frame.contentWindow) return;
      const data = typeof e.data === "string" ? safeParse(e.data) : e.data;
      if (!data) return;
      if (data.event === "ready") {
        for (const value of ["timeupdate", "play"]) {
          frame.contentWindow?.postMessage(JSON.stringify({ method: "addEventListener", value }), "*");
        }
      } else if ((data.event === "timeupdate" || data.event === "playProgress") && (data.data?.seconds ?? 0) > 0) {
        if (on) setVisible(true);
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [mountEmbed, on]);

  return (
    <div
      ref={rootRef}
      className={`overflow-hidden bg-ink-2 ${fill ? "absolute inset-0" : "relative aspect-video w-full"} ${className}`}
    >
      {poster && (
        <Image src={poster.src} alt={poster.alt} fill sizes={sizes} priority={priority} className="object-cover" />
      )}

      {allowed && src && (
        <video
          ref={videoRef}
          src={on || visible ? src : undefined /* don't download until first activation */}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${visible ? "opacity-100" : "opacity-0"}`}
        />
      )}

      {mountEmbed && embedSrc && (
        <iframe
          ref={iframeRef}
          src={embedSrc}
          title=""
          aria-hidden
          tabIndex={-1}
          allow="autoplay; fullscreen; encrypted-media"
          // Oversize slightly so letterboxing never shows, like object-fit: cover.
          className={`pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 border-0 transition-opacity duration-500 ${fill ? "h-[max(100%,56.25vw)] w-[max(100%,177.78svh)]" : "h-[112%] w-[112%]"} ${visible ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </div>
  );
}

function safeParse(s: string): { event?: string; data?: { seconds?: number } } | null {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
