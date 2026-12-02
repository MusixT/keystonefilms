"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { createFileAdapter, createVimeoAdapter, type PlaybackAdapter } from "./adapters";
import type { PlaybackSources, VideoSource, WorkImage } from "@/lib/types";
import { embedUrl, playableVimeoUrl } from "@/lib/video-source";
import { useFinePointer } from "@/hooks/useMedia";

type Props = {
  title: string;
  source: VideoSource;
  sources: PlaybackSources;
  poster: WorkImage | null;
  /** true: muted autoplay (always allowed). "try-sound": try with sound first (after a user gesture, e.g. auto-next), fall back to muted. */
  autoPlay?: boolean | "try-sound";
  /** Fires when the film ends. Pair with useCountdown for auto-next. */
  onEnded?: () => void;
  /** N key. */
  onNext?: () => void;
  /** Esc when not in theater mode (the work page closes). */
  onEscape?: () => void;
  onPlay?: () => void;
  /** Listen for shortcuts on the whole page (the work page), not only while the player has focus. */
  globalShortcuts?: boolean;
  /** Fill the parent instead of keeping a 16:9 box (full-viewport stage). */
  fill?: boolean;
  posterSizes?: string;
  className?: string;
  /** The overlay shows its own play label on desktop (md+): hide the centred one there. */
  overlayHasPlayLabel?: boolean;
  /** Rendered above the video while the controls are visible (CLOSE / title / NEXT on the work page). */
  overlay?: (state: {
    started: boolean;
    controlsVisible: boolean;
    paused: boolean;
    duration: string;
  }) => React.ReactNode;
};

const IDLE_MS = 2500;
const DOUBLE_TAP_MS = 300;
const TAP_SEEK = 10;
const KEY_SEEK = 5;

const fmt = (s: number) => {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};

type FsDocument = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => Promise<void> };
type FsElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };

function fullscreenElement() {
  const d = document as FsDocument;
  return d.fullscreenElement ?? d.webkitFullscreenElement ?? null;
}

function isTypingTarget(t: EventTarget | null) {
  return t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
}

export function VideoPlayer({
  title,
  source,
  sources,
  poster,
  autoPlay = false,
  onEnded,
  onNext,
  onEscape,
  onPlay,
  globalShortcuts = false,
  fill = false,
  posterSizes = "100vw",
  className = "",
  overlay,
  overlayHasPlayLabel = false,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const vimeoRef = useRef<HTMLDivElement>(null);
  const theaterButtonRef = useRef<HTMLButtonElement>(null);
  const adapterRef = useRef<PlaybackAdapter | null>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  const pendingPlay = useRef(false);
  const ready_ = useRef(false);
  const pendingAutoplay = useRef<(() => void) | null>(null);
  // Adapter setups run one after another, so a superseded setup has fully torn down before the next starts.
  const initChain = useRef<Promise<unknown>>(Promise.resolve());
  const lastTap = useRef<{ t: number; side: "left" | "right" } | null>(null);
  const singleTapTimer = useRef<number | undefined>(undefined);
  const callbacks = useRef({ onEnded, onNext, onEscape, onPlay });
  useEffect(() => {
    callbacks.current = { onEnded, onNext, onEscape, onPlay };
  }, [onEnded, onNext, onEscape, onPlay]);

  const finePointer = useFinePointer();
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
  const [theaterWanted, setTheater] = useState(false);
  // Theater is a desktop feature: it switches off by itself if the pointer changes.
  const theater = theaterWanted && finePointer;
  const [seekFlash, setSeekFlash] = useState<{ side: "left" | "right"; amount: number; key: number } | null>(null);

  const useFile = Boolean(sources.hls || sources.mp4);
  const useVimeo = !useFile && source.provider === "vimeo";

  const showControls = useCallback(() => {
    setControlsVisible(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      if (adapterRef.current && !adapterRef.current.paused) setControlsVisible(false);
    }, IDLE_MS);
  }, []);

  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  // Create the adapter once per source. The Vimeo iframe waits for an idle moment so it never competes
  // with the poster (the LCP image), unless autoplay asks for it straight away.
  useEffect(() => {
    let cancelled = false;
    let offs: Array<() => void> = [];

    const init = async () => {
      let adapter: PlaybackAdapter | null = null;
      const isCancelled = () => cancelled;
      if (useFile && videoRef.current) adapter = await createFileAdapter(videoRef.current, sources, isCancelled);
      else if (useVimeo && vimeoRef.current)
        adapter = await createVimeoAdapter(vimeoRef.current, { url: playableVimeoUrl(source.url), title }, isCancelled);
      if (!adapter || cancelled) return adapter?.destroy();

      const a = adapter;
      adapterRef.current = a;
      offs = [
        a.on("ready", () => {
          setReady(true);
          ready_.current = true;
          pendingAutoplay.current?.();
          pendingAutoplay.current = null;
          setDuration(a.duration || sources.duration || 0);
          if (pendingPlay.current) {
            pendingPlay.current = false;
            a.play().catch(() => {
              // Lost the user gesture while loading (iOS): start muted instead of not at all.
              a.setMuted(true);
              setMuted(true);
              void a.play().catch(() => setPaused(true));
            });
          }
        }),
        a.on("time", () => {
          setTime(a.currentTime);
          if (a.duration) setDuration(a.duration);
        }),
        a.on("progress", () => setBuffered(a.buffered)),
        a.on("play", () => {
          setPaused(false);
          setStarted(true);
          showControls(); // starts the idle timer
          callbacks.current.onPlay?.();
        }),
        a.on("pause", () => setPaused(true)),
        a.on("waiting", () => setWaiting(true)),
        a.on("playing", () => setWaiting(false)),
        a.on("ended", () => {
          setPaused(true);
          setControlsVisible(true);
          callbacks.current.onEnded?.();
        }),
      ];
      if (autoPlay) {
        const muted = () => {
          // Browsers always allow muted autoplay. Start muted, offer "Sound on".
          a.setMuted(true);
          setMuted(true);
          return a.play().catch(() => setPaused(true));
        };
        if (autoPlay === "try-sound") {
          setStarted(true);
          setWaiting(true);
          const go = () => void a.play().catch(muted);
          if (ready_.current) go();
          else pendingAutoplay.current = go;
        } else void muted();
      }
    };

    const queue = () => {
      initChain.current = initChain.current.then(() => (cancelled ? undefined : init())).catch(() => {});
    };
    let idle: number | undefined;
    if (autoPlay || useFile) queue();
    else {
      const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
      idle = ric(queue, { timeout: 1500 });
    }

    return () => {
      cancelled = true;
      if (idle !== undefined) (window.cancelIdleCallback ?? window.clearTimeout)(idle);
      offs.forEach((off) => off());
      adapterRef.current?.destroy();
      adapterRef.current = null;
      ready_.current = false;
      pendingAutoplay.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source.url, sources.hls, sources.mp4]);

  const play = useCallback(() => {
    const a = adapterRef.current;
    if (!a || !ready) {
      pendingPlay.current = true;
      setStarted(true);
      setWaiting(true);
      return;
    }
    void a.play().catch(() => setPaused(true));
  }, [ready]);

  const toggle = useCallback(() => {
    const a = adapterRef.current;
    if (a && !a.paused) a.pause();
    else play();
    showControls();
  }, [play, showControls]);

  const toggleMute = useCallback(() => {
    const a = adapterRef.current;
    if (!a) return;
    const next = !a.muted;
    a.setMuted(next);
    setMuted(next);
    showControls();
  }, [showControls]);

  const seekTo = useCallback(
    (t: number) => {
      const a = adapterRef.current;
      if (!a) return;
      const clamped = Math.max(0, Math.min(t, a.duration || t));
      a.seek(clamped);
      setTime(clamped);
      showControls();
    },
    [showControls],
  );

  const seekBy = useCallback((delta: number) => seekTo((adapterRef.current?.currentTime ?? 0) + delta), [seekTo]);

  const toggleTheater = useCallback(() => setTheater((t) => !t), []);

  const toggleFullscreen = useCallback(async () => {
    const el = rootRef.current as FsElement | null;
    if (!el) return;
    const d = document as FsDocument;
    try {
      if (fullscreenElement()) await (d.exitFullscreen?.() ?? d.webkitExitFullscreen?.());
      else if (el.requestFullscreen) await el.requestFullscreen();
      else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      else if (adapterRef.current?.requestFullscreen) await adapterRef.current.requestFullscreen();
      else setTheater((t) => !t);
    } catch {
      // iPhone Safari refuses element fullscreen: hand over to the engine's native fullscreen.
      await adapterRef.current?.requestFullscreen?.().catch(() => setTheater(true));
    }
  }, []);

  useEffect(() => {
    const onFs = () => setFullscreen(fullscreenElement() === rootRef.current);
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("webkitfullscreenchange", onFs);
    return () => {
      document.removeEventListener("fullscreenchange", onFs);
      document.removeEventListener("webkitfullscreenchange", onFs);
    };
  }, []);

  // Theater: the page chrome hides (see globals.css) and the player takes the viewport.
  useEffect(() => {
    if (!theater) return;
    const html = document.documentElement;
    html.dataset.theater = "";
    const button = theaterButtonRef.current;
    rootRef.current?.focus({ preventScroll: true });
    return () => {
      delete html.dataset.theater;
      button?.focus({ preventScroll: true });
    };
  }, [theater]);

  const handleKey = useCallback(
    (e: KeyboardEvent | React.KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      const k = e.key.toLowerCase();
      const onControl =
        e.target instanceof HTMLElement && e.target !== rootRef.current && e.target.closest("button, a, [role=slider]");
      // Let Space and Enter activate whatever button or link has focus.
      if ((k === " " || k === "enter") && onControl) return;

      let handled = true;
      if (k === " " || k === "k") toggle();
      else if (k === "f") void toggleFullscreen();
      else if (k === "m") toggleMute();
      else if (k === "t" && finePointer) toggleTheater();
      else if (k === "arrowright") seekBy(KEY_SEEK);
      else if (k === "arrowleft") seekBy(-KEY_SEEK);
      else if (k === "home") seekTo(0);
      else if (k === "end") seekTo(duration);
      else if (k === "n" && callbacks.current.onNext) callbacks.current.onNext();
      else if (k === "escape" && theater) setTheater(false);
      else if (k === "escape" && callbacks.current.onEscape && !fullscreenElement()) callbacks.current.onEscape();
      else handled = false;
      if (handled) {
        e.preventDefault();
        e.stopPropagation();
        showControls();
      }
    },
    [toggle, toggleFullscreen, toggleMute, toggleTheater, seekBy, seekTo, duration, theater, finePointer, showControls],
  );

  useEffect(() => {
    if (!globalShortcuts) return;
    const onDoc = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      // Outside the player, only react when nothing interactive has focus (Esc always works).
      if (e.key !== "Escape" && t && t !== document.body && !rootRef.current?.contains(t)) return;
      handleKey(e);
    };
    document.addEventListener("keydown", onDoc);
    return () => document.removeEventListener("keydown", onDoc);
  }, [globalShortcuts, handleKey]);

  // Tap layer. Mouse: click toggles play, double-click toggles fullscreen.
  // Touch: tap shows or hides the controls, double-tap on the left or right half seeks 10s.
  const onTapLayer = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse") {
      if (e.detail === 2) void toggleFullscreen();
      else toggle();
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const side = e.clientX - rect.left < rect.width / 2 ? "left" : "right";
    const now = performance.now();
    const prev = lastTap.current;
    if (prev && now - prev.t < DOUBLE_TAP_MS && prev.side === side) {
      window.clearTimeout(singleTapTimer.current);
      const delta = side === "left" ? -TAP_SEEK : TAP_SEEK;
      seekBy(delta);
      setSeekFlash((f) => ({
        side,
        amount: f && f.side === side ? f.amount + TAP_SEEK : TAP_SEEK,
        key: now,
      }));
      lastTap.current = { t: now, side }; // keep tapping to keep seeking
      return;
    }
    lastTap.current = { t: now, side };
    window.clearTimeout(singleTapTimer.current);
    singleTapTimer.current = window.setTimeout(() => {
      if (controlsVisible && !paused) {
        window.clearTimeout(hideTimer.current);
        setControlsVisible(false);
      } else showControls();
    }, DOUBLE_TAP_MS);
  };

  useEffect(() => {
    if (!seekFlash) return;
    const t = window.setTimeout(() => setSeekFlash(null), 650);
    return () => window.clearTimeout(t);
  }, [seekFlash]);

  const onScrub = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    seekTo(ratio * duration);
  };

  // The single YouTube work: plain privacy-friendly embed until it's moved to Vimeo.
  if (source.provider === "youtube") {
    return (
      <div className={`relative w-full bg-ink ${fill ? "h-full" : "aspect-video"} ${className}`}>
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
  const chromeVisible = !started || controlsVisible || paused;
  const sizing = theater
    ? "fixed inset-0 z-[70] h-svh"
    : fullscreen
      ? "h-full"
      : fill
        ? "absolute inset-0"
        : "relative aspect-video";

  return (
    <div
      ref={rootRef}
      role="region"
      aria-label={`Video player: ${title}`}
      tabIndex={-1}
      onKeyDown={globalShortcuts ? undefined : handleKey}
      onPointerMove={(e) => e.pointerType === "mouse" && showControls()}
      onFocus={showControls}
      data-theater={theater || undefined}
      data-idle={!chromeVisible || undefined}
      className={`video-player group w-full overflow-hidden bg-ink outline-none ${sizing} ${className}`}
    >
      {/* Engine */}
      {useFile && <video ref={videoRef} playsInline preload="metadata" className="absolute inset-0 h-full w-full" />}
      {useVimeo && (
        <div ref={vimeoRef} className="pointer-events-none absolute inset-0 [&_iframe]:h-full [&_iframe]:w-full" />
      )}

      {/* Poster until first frame: it's also the LCP image, so it's server-rendered */}
      {poster && (!started || (waiting && time === 0)) && (
        <Image src={poster.src} alt={poster.alt} fill priority sizes={posterSizes} className="object-cover" />
      )}

      {/* Tap / click layer above the engine (the Vimeo iframe never gets pointer events) */}
      {started && (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onPointerUp={onTapLayer}
          onContextMenu={(e) => e.preventDefault()}
          className="absolute inset-0 touch-manipulation"
        />
      )}

      {/* Double-tap seek feedback */}
      {seekFlash && (
        <div
          key={seekFlash.key}
          aria-hidden
          className={`seek-flash label pointer-events-none absolute top-1/2 -translate-y-1/2 text-paper ${seekFlash.side === "left" ? "left-[12%]" : "right-[12%]"}`}
        >
          {seekFlash.side === "left" ? `« ${seekFlash.amount}s` : `${seekFlash.amount}s »`}
        </div>
      )}
      <span className="sr-only" aria-live="polite">
        {seekFlash ? `${seekFlash.side === "left" ? "Back" : "Forward"} ${seekFlash.amount} seconds` : ""}
      </span>

      {/* Big centre play button before first play */}
      {!started && (
        <button
          type="button"
          onClick={() => {
            play();
            rootRef.current?.focus({ preventScroll: true });
          }}
          data-cursor="play"
          className="absolute inset-0 grid place-items-center bg-ink/25 text-paper transition-colors hover:bg-ink/5"
          aria-label={`Play ${title}${duration ? `, ${fmt(duration)}` : ""}`}
        >
          <span
            className={`label flex items-center gap-3 border border-paper/60 bg-ink/30 px-5 py-3 backdrop-blur-sm ${overlayHasPlayLabel ? "md:hidden" : ""}`}
          >
            <svg width="12" height="14" viewBox="0 0 14 16" aria-hidden>
              <path d="M0 0L14 8L0 16Z" fill="currentColor" />
            </svg>
            Play {duration ? `· ${fmt(duration)}` : ""}
          </span>
        </button>
      )}

      {waiting && started && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-paper/30 border-t-orange motion-reduce:animate-none" />
        </div>
      )}

      {overlay?.({ started, controlsVisible: chromeVisible, paused, duration: duration ? fmt(duration) : "" })}

      {/* Muted autoplay: one clear way to get sound */}
      {started && muted && (
        <button
          type="button"
          onClick={toggleMute}
          className="label absolute top-4 right-4 z-10 bg-ink/60 px-3 py-2 backdrop-blur-sm"
        >
          [ Sound on ]
        </button>
      )}

      {/* Control bar */}
      {started && (
        <div
          // The gradient never takes taps (it covers half a phone-sized player); only the controls do.
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-ink/85 to-transparent px-4 pt-8 pb-[max(0.25rem,env(safe-area-inset-bottom))] transition-opacity duration-300 md:px-6 md:pt-12 ${chromeVisible ? "opacity-100 [&_[role=slider]]:pointer-events-auto [&_button]:pointer-events-auto" : "opacity-0"}`}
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
              if (e.currentTarget.hasPointerCapture(e.pointerId)) onScrub(e);
            }}
            className="group/scrub relative h-7 cursor-pointer touch-none"
          >
            <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-paper/20 transition-[height] group-hover/scrub:h-[3px]" />
            <div
              data-testid="buffered"
              className="absolute top-1/2 left-0 h-px -translate-y-1/2 bg-paper/45 transition-[height] group-hover/scrub:h-[3px]"
              style={{ width: `${buffered * 100}%` }}
            />
            <div
              className="absolute top-1/2 left-0 h-[2px] -translate-y-1/2 bg-orange transition-[height] group-hover/scrub:h-[3px]"
              style={{ width: `${progress}%` }}
            />
            <div
              className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange opacity-0 transition-opacity group-hover/scrub:opacity-100 group-focus-visible/scrub:opacity-100"
              style={{ left: `${progress}%` }}
            />
          </div>

          <div className="label flex items-center justify-between gap-3 whitespace-nowrap text-paper">
            <div className="flex items-center gap-3 md:gap-6">
              <button type="button" onClick={toggle} className="min-h-11 min-w-[9ch] text-left max-[380px]:min-w-0">
                {paused ? "[ Play ]" : "[ Pause ]"}
              </button>
              <span className="text-mute tabular-nums">
                {fmt(time)}
                <span className="max-[400px]:hidden"> / {fmt(duration)}</span>
              </span>
            </div>
            <div className="flex items-center gap-3 md:gap-6">
              <button type="button" onClick={toggleMute} className="min-h-11" aria-pressed={muted}>
                {muted ? "[ Unmute ]" : "[ Mute ]"}
              </button>
              {finePointer && (
                <button
                  ref={theaterButtonRef}
                  type="button"
                  onClick={toggleTheater}
                  aria-pressed={theater}
                  className="hidden min-h-11 lg:inline"
                >
                  {theater ? "[ Exit theater ]" : "[ Theater ]"}
                </button>
              )}
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                className="min-h-11"
                aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
              >
                {fullscreen ? (
                  "[ Exit ]"
                ) : (
                  <>
                    <span className="sm:hidden">[ Full ]</span>
                    <span className="max-sm:hidden">[ Fullscreen ]</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
