export type WorkTypeSlug = "commercial" | "feature-films" | "animation";

export type VideoSource =
  | { provider: "vimeo"; id: string; hash?: string; url: string }
  | { provider: "youtube"; id: string; url: string }
  | { provider: "none"; url: string };

export type WorkImage = {
  src: string;
  width: number;
  height: number;
  alt: string;
};

export type Credit = { label: string; value: string };

export type Work = {
  id: number;
  slug: string;
  title: string;
  types: WorkTypeSlug[];
  primaryType: WorkTypeSlug;
  date: string; // ISO
  modified: string; // ISO
  credits: Credit[];
  director?: string;
  image: WorkImage | null;
  video: VideoSource;
};

/** Playable media resolved from Vimeo (or not, if we only have SDK access). */
export type PlaybackSources = {
  hls?: string; // adaptive stream, best option
  mp4?: string; // full-quality progressive file
  previewMp4?: string; // smallest rendition, used for muted hover/scroll previews
  duration?: number; // seconds
  width?: number;
  height?: number;
  thumbnail?: string;
};
