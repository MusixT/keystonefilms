"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { createFileAdapter, createVimeoAdapter, type PlaybackAdapter } from "./adapters";
import type { PlaybackSources, VideoSource, WorkImage } from "@/lib/types";
import { embedUrl, playableVimeoUrl } from "@/lib/video-source";

type Props = {
  title: string;
  source: VideoSource;
  sources: PlaybackSources;
  poster: WorkImage | null;
  autoPlay?: boolean;
  onEnded?: () => void;
  className?: string;
};

const fmt = (s: number) => {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};

export function VideoPlayer({ title, source, sources, poster, autoPlay = false, onEnded, className = "" }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const vimeoRef = useRef<HTMLDivElement>(null);
  const adapterRef = useRef<PlaybackAdapter | null>(null);
  const hideTimer = useRef<number | undefined>(undefined);

  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(true);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(sources.duration ?? 0);
  const [buffered, setBuffered] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);

  const useFile = Boolean(sources.hls || sources.mp4);
  const useVimeo = !useFile && source.provider === "vimeo";

  // Create the adapter once per source.
  useEffect(() => {
    let cancelled = false;
    let offs: Array<() => void> = [];

    (async () => {
      let adapter: PlaybackAdapter | null = null;
      if (useFile && videoRef.current) adapter = await createFileAdapter(videoRef.current, sources);
      else if (useVimeo && vimeoRef.current)
        adapter = await createVimeoAdapter(vimeoRef.current, { url: playableVimeoUrl(source.url) });
      if (!adapter || cancelled) return adapter?.destroy();

      adapterRef.current = adapter;
      offs = [
        adapter.on("ready", () => {
          setReady(true);
          setDuration(adapter!.duration || sources.duration || 0);
        }),
        adapter.on("time", () => {
          setTime(adapter!.currentTime);
          if (adapter!.duration) setDuration(adapter!.duration);
        }),
        adapter.on("progress", () => setBuffered(adapter!.buffered)),
        adapter.on("play", () => {
          setPaused(false);
          setStarted(true);
        }),
        adapter.on("pause", () => setPaused(true)),
        adapter.on("waiting", () => setWaiting(true)),
        adapter.on("playing", () => setWaiting(false)),
        adapter.on("ended", () => {
          setPaused(true);
          onEnded?.();
        }),
      ];
      if (autoPlay) {
        // Browsers allow autoplay only when muted. Start muted, offer "Sound on".
        adapter.setMuted(true);
        setMuted(true);
        adapter.play().catch(() => setPaused(true));
      }
    })();

    return () => {
      cancelled = true;
      offs.forEach((off) => off());
      adapterRef.current?.destroy();
      adapterRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source.url, sources.hls, sources.mp4]);

  const showControls = useCallback(() => {
    setControlsVisible(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      if (!adapterRef.current?.paused) setControlsVisible(false);
    }, 2500);
  }, []);

  const toggle = useCallback(() => {
    const a = adapterRef.current;
    if (!a) return;
    if (a.paused) void a.play();
    else a.pause();
    showControls();
  }, [showControls]);

  const toggleMute = useCallback(() => {
    const a = adapterRef.current;
    if (!a) return;
    const next = !a.muted;
    a.setMuted(next);
    setMuted(next);
  }, []);

  const seekBy = useCallback(
    (delta: number) => {
      const a = adapterRef.current;
      if (!a) return;
      a.seek(a.currentTime + delta);
      showControls();
    },
    [showControls],
  );

  const toggleFullscreen = useCallback(async () => {
    const el = rootRef.current;
    const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!el) return;
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (el.requestFullscreen) await el.requestFullscreen();
    else video?.webkitEnterFullscreen?.(); // iOS Safari: native fullscreen on the video element only
  }, []);

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Keyboard shortcuts while the player (or anything inside it) has focus.
  const onKeyDown = (e: React.KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (k === " " || k === "k") {
      e.preventDefault();
      toggle();
    } else if (k === "f") {
      e.preventDefault();
      void toggleFullscreen();
    } else if (k === "m") {
      e.preventDefault();
      toggleMute();
    } else if (k === "arrowright") {
      e.preventDefault();
      seekBy(5);
    } else if (k === "arrowleft") {
      e.preventDefault();
      seekBy(-5);
    }
  };

  const onScrub = (e: React.PointerEvent<HTMLDivElement>) => {
    const a = adapterRef.current;
    if (!a || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    a.seek(ratio * duration);
    setTime(ratio * duration);
  };

  // The single YouTube work: plain privacy-friendly embed until it's moved to Vimeo.
  if (source.provider === "youtube") {
    return (
      <div className={`relative aspect-video w-full bg-ink ${className}`}>
        <iframe
          src={embedUrl(source)}
          title={title}
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      </div>
    );
  }

  const progress = duration ? (time / duration) * 100 : 0;

  return (
    <div
      ref={rootRef}
      role="region"
      aria-label={`Video player: ${title}`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerMove={showControls}
      className={`group relative aspect-video w-full overflow-hidden bg-ink outline-none focus-visible:ring-2 focus-visible:ring-orange ${fullscreen ? "h-full" : ""} ${className}`}
    >
      {/* Engine */}
      {useFile && (
        <video
          ref={videoRef}
          playsInline
          preload="metadata"
          className="absolute inset-0 h-full w-full object-contain"
          onClick={toggle}
        />
      )}
      {useVimeo && (
        <div ref={vimeoRef} className="pointer-events-none absolute inset-0 [&_iframe]:h-full [&_iframe]:w-full" />
      )}

      {/* Poster until first play: it's also the LCP image, so it's server-rendered */}
      {poster && !started && (
        <Image src={poster.src} alt={poster.alt} fill priority sizes="100vw" className="object-cover" />
      )}

      {/* Big centre play button (keystone shape) before first play */}
      {!started && (
        <button
          type="button"
          onClick={toggle}
          disabled={!ready && !useVimeo}
          className="absolute inset-0 grid place-items-center bg-ink/30 text-paper transition-colors hover:bg-ink/10"
          aria-label={`Play ${title}`}
        >
          <span className="flex items-center gap-3 border border-paper/60 px-5 py-3 font-mono text-xs tracking-[0.08em] uppercase backdrop-blur-sm">
            <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden>
              <path d="M0 0L14 8L0 16Z" fill="currentColor" />
            </svg>
            Play {duration ? `· ${fmt(duration)}` : ""}
          </span>
        </button>
      )}

      {/* Tap layer for mobile: shows controls instead of pausing on first tap */}
      {started && useVimeo && (
        <button type="button" aria-label={paused ? "Play" : "Pause"} onClick={toggle} className="absolute inset-0" />
      )}

      {waiting && started && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-paper/30 border-t-orange" />
        </div>
      )}

      {/* Muted autoplay: one clear way to get sound */}
      {started && muted && (
        <button
          type="button"
          onClick={toggleMute}
          className="absolute top-4 right-4 bg-ink/60 px-3 py-2 font-mono text-[11px] tracking-[0.08em] text-paper uppercase backdrop-blur-sm"
        >
          [ Sound on ]
        </button>
      )}

      {/* Control bar */}
      {started && (
        <div
          className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 to-transparent px-4 pt-10 pb-3 transition-opacity duration-300 ${controlsVisible || paused ? "opacity-100" : "opacity-0"}`}
        >
          <div
            role="slider"
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(time)}
            aria-valuetext={`${fmt(time)} of ${fmt(duration)}`}
            tabIndex={0}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              onScrub(e);
            }}
            onPointerMove={(e) => {
              if (e.buttons === 1) onScrub(e);
            }}
            className="relative mb-3 h-6 cursor-pointer touch-none"
          >
            <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-paper/20" />
            <div
              className="absolute top-1/2 left-0 h-px -translate-y-1/2 bg-paper/40"
              style={{ width: `${buffered * 100}%` }}
            />
            <div
              className="absolute top-1/2 left-0 h-[2px] -translate-y-1/2 bg-orange"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="flex items-center justify-between font-mono text-[11px] tracking-[0.08em] text-paper uppercase">
            <div className="flex items-center gap-5">
              <button type="button" onClick={toggle} className="min-h-11 min-w-11 text-left">
                {paused ? "[ Play ]" : "[ Pause ]"}
              </button>
              <span className="text-mute tabular-nums">
                {fmt(time)} / {fmt(duration)}
              </span>
            </div>
            <div className="flex items-center gap-5">
              <button type="button" onClick={toggleMute} className="min-h-11">
                {muted ? "[ Unmute ]" : "[ Mute ]"}
              </button>
              <button type="button" onClick={() => void toggleFullscreen()} className="min-h-11">
                {fullscreen ? "[ Exit ]" : "[ Fullscreen ]"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
