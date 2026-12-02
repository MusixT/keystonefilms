import type { PlaybackSources, Work, WorkImage } from "./types";

/** The slice of a Work that client components need. Keeps the RSC payload small. */
export type CardWork = {
  slug: string;
  title: string;
  director?: string;
  image: WorkImage | null;
  /** Vimeo URL for the background-embed preview (default). */
  vimeoUrl?: string;
  /** Small MP4 rendition, only when a Vimeo token is configured. */
  previewMp4?: string;
  credits: Work["credits"];
};

export function toCardWork(work: Work, sources?: PlaybackSources): CardWork {
  return {
    slug: work.slug,
    title: work.title,
    director: work.director,
    image: work.image,
    vimeoUrl: work.video.provider === "vimeo" ? work.video.url : undefined,
    previewMp4: sources?.previewMp4,
    credits: work.credits,
  };
}
