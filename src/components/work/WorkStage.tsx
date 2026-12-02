"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, useSyncExternalStore, ViewTransition } from "react";
import { PreviewVideo } from "@/components/video/PreviewVideo";
import { VideoPlayer } from "@/components/video/VideoPlayer";
import { useCountdown } from "@/hooks/useCountdown";
import type { CardWork } from "@/lib/card";
import { getReturnPoint, requestAutoplay, requestRestore, takeAutoplay } from "@/lib/return-point";
import type { PlaybackSources, VideoSource, WorkImage } from "@/lib/types";

type Props = {
  slug: string;
  title: string;
  subtitle: string;
  source: VideoSource;
  sources: PlaybackSources;
  poster: WorkImage | null;
  next: CardWork | null;
  /** List for this work's type: CLOSE target when we don't know where the viewer came from. */
  fallbackListPath: string;
};

const COUNTDOWN_S = 5;

/** Development only: ?file=<url> plays a file instead of Vimeo (Keystone's videos don't play on localhost). */
function useDevFile() {
  return useSyncExternalStore(
    () => () => {},
    () => (process.env.NODE_ENV === "development" ? new URLSearchParams(location.search).get("file") : null),
    () => null,
  );
}

/**
 * Work page stage. Desktop: the player fills the viewport with CLOSE (top left), title (left middle) and
 * NEXT (bottom right) over it. Mobile: a 16:9 player under the header, CLOSE and NEXT in a row below.
 * When the film ends, NEXT shows a 5s countdown ring and auto-advances unless cancelled.
 */
export function WorkStage({ slug, title, subtitle, source, sources, poster, next, fallbackListPath }: Props) {
  const router = useRouter();
  // Arriving through auto-next: start playing (only possible on client navigation, so no hydration concern).
  const [autoPlay] = useState(() => typeof window !== "undefined" && takeAutoplay(slug));
  const [nextHover, setNextHover] = useState(false);
  const devFile = useDevFile();

  const goNext = useCallback(() => {
    if (!next) return;
    requestAutoplay(next.slug);
    router.push(`/works/${next.slug}/`, { transitionTypes: ["nav-forward"] });
  }, [next, router]);

  const countdown = useCountdown(COUNTDOWN_S, goNext);

  const close = useCallback(() => {
    const point = getReturnPoint();
    if (point) {
      requestRestore(point);
      router.push(point.path, { scroll: false, transitionTypes: ["nav-back"] });
    } else router.push(fallbackListPath, { transitionTypes: ["nav-back"] });
  }, [router, fallbackListPath]);

  const onCloseClick = (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    close();
  };

  const nextBlock = (compact: boolean) =>
    next && (
      <div className={`flex items-center gap-4 ${compact ? "" : "pointer-events-auto"}`}>
        {countdown.running && (
          <button type="button" onClick={countdown.cancel} className="label text-paper">
            [ Cancel ]
          </button>
        )}
        <Link
          href={`/works/${next.slug}/`}
          transitionTypes={["nav-forward"]}
          onPointerEnter={() => setNextHover(true)}
          onPointerLeave={() => setNextHover(false)}
          onFocus={() => setNextHover(true)}
          onBlur={() => setNextHover(false)}
          onClick={() => requestAutoplay(next.slug)}
          data-cursor="play"
          className="group flex items-center gap-4"
        >
          <span className="label text-right">
            <span className={`block ${countdown.running ? "text-orange" : "text-mute"}`}>
              {countdown.running ? `Next in ${countdown.remaining}` : "Next"}
            </span>
            <span className="block max-w-[28ch] truncate text-paper transition-colors group-hover:text-sand">
              {next.title}
            </span>
          </span>
          {!compact && (
            <span className="relative block w-44 shrink-0 lg:w-56">
              <PreviewVideo
                poster={next.image}
                vimeoUrl={next.vimeoUrl}
                src={next.previewMp4}
                active={nextHover || countdown.running}
                sizes="224px"
              />
              {countdown.running && (
                <span className="absolute inset-0 grid place-items-center bg-ink/40">
                  <svg viewBox="0 0 48 48" className="h-14 w-14 -rotate-90" aria-hidden>
                    <circle
                      cx="24"
                      cy="24"
                      r="21"
                      fill="rgb(14 14 14 / 0.6)"
                      stroke="rgb(243 239 233 / 0.25)"
                      strokeWidth="2"
                    />
                    <circle
                      cx="24"
                      cy="24"
                      r="21"
                      fill="none"
                      stroke="var(--color-orange)"
                      strokeWidth="2"
                      pathLength={1}
                      strokeDasharray={1}
                      strokeDashoffset={1 - countdown.progress}
                    />
                  </svg>
                  <span className="label absolute text-paper tabular-nums">{countdown.remaining}</span>
                </span>
              )}
            </span>
          )}
        </Link>
      </div>
    );

  return (
    <section data-hero aria-label={title} className="relative bg-ink pt-16 md:h-svh md:pt-0">
      <ViewTransition name={`work-${slug}`} share="morph" default="none">
        <div className="relative aspect-video w-full md:absolute md:inset-0 md:aspect-auto">
          <VideoPlayer
            title={title}
            source={source}
            sources={devFile ? { ...sources, mp4: devFile } : sources}
            poster={poster}
            autoPlay={autoPlay ? "try-sound" : false}
            fill
            globalShortcuts
            onEnded={() => next && countdown.start()}
            onPlay={countdown.cancel}
            onNext={next ? goNext : undefined}
            onEscape={countdown.running ? countdown.cancel : close}
            overlayHasPlayLabel
            overlay={({ started, controlsVisible, paused, duration }) => (
              <div
                className={`pointer-events-none absolute inset-0 hidden transition-opacity duration-500 md:block ${
                  controlsVisible || countdown.running ? "opacity-100" : "opacity-0"
                }`}
              >
                <div className="absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-ink/70 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-ink/70 to-transparent" />
                <Link
                  href={fallbackListPath}
                  onClick={onCloseClick}
                  className="bracket-link label pointer-events-auto absolute top-24 left-8 inline-flex gap-[0.6ch]"
                >
                  <span aria-hidden>[</span>
                  <span className="bracket-link__label">Close</span>
                  <span aria-hidden>]</span>
                </Link>
                <div
                  className={`absolute top-1/2 left-8 max-w-[min(60vw,58rem)] -translate-y-1/2 transition-opacity duration-500 ${
                    !started || paused ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <p className="display text-[clamp(3rem,7vw,7.5rem)] text-balance [text-shadow:0_2px_30px_rgb(0_0_0/0.35)]">
                    {title}
                  </p>
                  <p className="label mt-4 text-paper/80">{subtitle}</p>
                  {!started && (
                    <span
                      aria-hidden
                      className="label mt-8 inline-flex items-center gap-3 border border-paper/60 bg-ink/30 px-5 py-3 backdrop-blur-sm"
                    >
                      <svg width="12" height="14" viewBox="0 0 14 16">
                        <path d="M0 0L14 8L0 16Z" fill="currentColor" />
                      </svg>
                      Play{duration ? ` · ${duration}` : ""}
                    </span>
                  )}
                </div>
                <div className="absolute right-8 bottom-28">{nextBlock(false)}</div>
              </div>
            )}
          />
        </div>
      </ViewTransition>

      {/* Mobile: CLOSE and NEXT under the player */}
      <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 md:hidden">
        <Link href={fallbackListPath} onClick={onCloseClick} className="bracket-link label inline-flex gap-[0.6ch]">
          <span aria-hidden>[</span>
          <span className="bracket-link__label">Close</span>
          <span aria-hidden>]</span>
        </Link>
        {nextBlock(true)}
      </div>
    </section>
  );
}
