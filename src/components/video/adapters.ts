"use client";

/**
 * One interface, two engines. The UI in VideoPlayer.tsx only talks to PlaybackAdapter,
 * so switching a work from SDK playback to file playback needs no UI changes.
 */
export type PlaybackEvent = "play" | "pause" | "time" | "progress" | "ended" | "ready" | "waiting" | "playing";

export interface PlaybackAdapter {
  play(): Promise<void>;
  pause(): void;
  seek(seconds: number): void;
  setMuted(muted: boolean): void;
  readonly currentTime: number;
  readonly duration: number;
  readonly buffered: number; // 0..1
  readonly paused: boolean;
  readonly muted: boolean;
  /** Engine-level fullscreen, for browsers without element fullscreen (iPhone Safari). */
  requestFullscreen?(): Promise<void>;
  on(event: PlaybackEvent, cb: () => void): () => void;
  destroy(): void;
}

class Emitter {
  private map = new Map<PlaybackEvent, Set<() => void>>();
  on(e: PlaybackEvent, cb: () => void) {
    if (!this.map.has(e)) this.map.set(e, new Set());
    this.map.get(e)!.add(cb);
    return () => this.map.get(e)?.delete(cb);
  }
  emit(e: PlaybackEvent) {
    this.map.get(e)?.forEach((cb) => cb());
  }
}

/** Native <video> with HLS (hls.js where Safari-style native HLS is missing) or MP4. */
/**
 * Both factories are async (dynamic imports). `isCancelled` is checked after every await so a
 * superseded call (React dev double-effects, fast source changes) never touches the element.
 */
export async function createFileAdapter(
  video: HTMLVideoElement,
  src: { hls?: string; mp4?: string },
  isCancelled: () => boolean = () => false,
): Promise<PlaybackAdapter | null> {
  const em = new Emitter();
  let hls: import("hls.js").default | null = null;

  if (src.hls && video.canPlayType("application/vnd.apple.mpegurl")) {
    video.src = src.hls;
  } else if (src.hls) {
    const Hls = (await import("hls.js")).default;
    if (isCancelled()) return null;
    if (Hls.isSupported()) {
      hls = new Hls({ capLevelToPlayerSize: true, startLevel: -1 });
      hls.loadSource(src.hls);
      hls.attachMedia(video);
    } else if (src.mp4) {
      video.src = src.mp4;
    }
  } else if (src.mp4) {
    video.src = src.mp4;
  }

  const map: Array<[keyof HTMLMediaElementEventMap, PlaybackEvent]> = [
    ["play", "play"],
    ["pause", "pause"],
    ["timeupdate", "time"],
    ["progress", "progress"],
    ["ended", "ended"],
    ["loadedmetadata", "ready"],
    ["waiting", "waiting"],
    ["playing", "playing"],
  ];
  const handlers = map.map(([native, ours]) => {
    const h = () => em.emit(ours);
    video.addEventListener(native, h);
    return () => video.removeEventListener(native, h);
  });

  return {
    play: () => video.play(),
    pause: () => video.pause(),
    seek: (s) => {
      video.currentTime = Math.max(0, Math.min(s, video.duration || s));
    },
    setMuted: (m) => {
      video.muted = m;
    },
    get currentTime() {
      return video.currentTime;
    },
    get duration() {
      return Number.isFinite(video.duration) ? video.duration : 0;
    },
    get buffered() {
      const d = video.duration;
      if (!d || !video.buffered.length) return 0;
      return video.buffered.end(video.buffered.length - 1) / d;
    },
    get paused() {
      return video.paused;
    },
    get muted() {
      return video.muted;
    },
    requestFullscreen: async () => {
      (video as HTMLVideoElement & { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen?.();
    },
    on: (e, cb) => em.on(e, cb),
    destroy: () => {
      handlers.forEach((off) => off());
      hls?.destroy();
      video.removeAttribute("src");
      video.load();
    },
  };
}

/** Vimeo SDK with its UI hidden. Needs a Vimeo plan that allows `controls: false`. */
export async function createVimeoAdapter(
  el: HTMLElement,
  opts: { url: string; muted?: boolean; loop?: boolean; title?: string },
  isCancelled: () => boolean = () => false,
): Promise<PlaybackAdapter | null> {
  const { default: Player } = await import("@vimeo/player");
  if (isCancelled()) return null;
  const em = new Emitter();
  const player = new Player(el, {
    url: opts.url as `https://vimeo.com/${string}`,
    controls: false,
    autopause: false,
    playsinline: true,
    dnt: true,
    muted: opts.muted ?? false,
    loop: opts.loop ?? false,
    responsive: true,
    title: false,
    byline: false,
    portrait: false,
  });

  const state = { time: 0, duration: 0, buffered: 0, paused: true, muted: opts.muted ?? false };
  // The SDK's iframe has no title: give it one for screen readers as soon as it is inserted.
  const label = opts.title ? `Video: ${opts.title}` : "Video";
  const titleFrame = () => {
    const frame = el.querySelector("iframe");
    if (frame && !frame.title) {
      frame.title = label;
      frame.tabIndex = -1; // our controls drive playback; the hidden iframe is never a Tab stop
    }
    return Boolean(frame);
  };
  if (!titleFrame()) {
    const mo = new MutationObserver(() => titleFrame() && mo.disconnect());
    mo.observe(el, { childList: true, subtree: true });
  }
  // A video that refuses to embed (e.g. the domain lock on localhost) rejects ready(): handle it quietly.
  player.ready().catch(() => {});

  player.on("timeupdate", (d: { seconds: number; duration: number }) => {
    state.time = d.seconds;
    state.duration = d.duration;
    em.emit("time");
  });
  player.on("progress", (d: { percent: number }) => {
    state.buffered = d.percent;
    em.emit("progress");
  });
  player.on("play", () => {
    state.paused = false;
    em.emit("play");
  });
  player.on("playing", () => em.emit("playing"));
  player.on("pause", () => {
    state.paused = true;
    em.emit("pause");
  });
  player.on("ended", () => {
    state.paused = true;
    em.emit("ended");
  });
  player.on("bufferstart", () => em.emit("waiting"));
  player.on("bufferend", () => em.emit("playing"));
  player.on("loaded", async () => {
    state.duration = await player.getDuration();
    em.emit("ready");
  });

  return {
    play: () => player.play().then(() => undefined),
    pause: () => {
      void player.pause();
    },
    seek: (s) => {
      state.time = s;
      void player.setCurrentTime(s);
    },
    setMuted: (m) => {
      state.muted = m;
      void player.setMuted(m);
    },
    get currentTime() {
      return state.time;
    },
    get duration() {
      return state.duration;
    },
    get buffered() {
      return state.buffered;
    },
    get paused() {
      return state.paused;
    },
    get muted() {
      return state.muted;
    },
    requestFullscreen: () => player.requestFullscreen(),
    on: (e, cb) => em.on(e, cb),
    destroy: () => {
      void player.destroy();
    },
  };
}
