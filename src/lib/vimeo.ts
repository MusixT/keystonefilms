import "server-only";
import type { PlaybackSources, VideoSource } from "./types";

/**
 * Two ways to get playable media from Vimeo:
 *
 * 1. VIMEO_ACCESS_TOKEN set (token from the Vimeo account that owns the videos, scopes: public private video_files).
 *    The API returns HLS and MP4 file links, so we play them in our own <video> element. This is what
 *    1820 Productions does, gives the best custom player and real hover previews. Needs a Vimeo plan
 *    that includes direct video file access.
 *
 * 2. No token (DEFAULT, tested Dec 2026). oEmbed for duration/thumbnail, and the player uses the Vimeo SDK
 *    with `controls: false`: Keystone's paid plan hides all Vimeo UI, our controls sit on top.
 *    Previews use the WP thumbnail plus a `background=1` embed that loads only when activated.
 *
 * Keystone's videos only play on approved embed domains (keystonefilms.com). Staging must run on a
 * domain Vimeo accepts, and local dev can swap in a public test video (see NEXT_PUBLIC_VIMEO_DEV_URL).
 */
const TOKEN = process.env.VIMEO_ACCESS_TOKEN;
const DAY = 60 * 60 * 24;

type ApiFile = { quality: string; rendition?: string; type: string; width?: number; height?: number; link: string };
type ApiVideo = {
  duration: number;
  width: number;
  height: number;
  files?: ApiFile[];
  play?: {
    hls?: { link: string };
    progressive?: Array<{ rendition: string; width: number; height: number; link: string; type: string }>;
  };
  pictures?: { base_link?: string };
};

export async function getPlaybackSources(source: VideoSource): Promise<PlaybackSources> {
  if (source.provider !== "vimeo") return {};
  try {
    return TOKEN ? await fromApi(source.id, source.hash) : await fromOembed(source.url);
  } catch (err) {
    console.warn(`[vimeo] ${source.id}:`, (err as Error).message);
    return {};
  }
}

async function fromApi(id: string, hash?: string): Promise<PlaybackSources> {
  const fields = "duration,width,height,files,play,pictures.base_link";
  const path = hash ? `/videos/${id}:${hash}` : `/videos/${id}`;
  const res = await fetch(`https://api.vimeo.com${path}?fields=${fields}`, {
    headers: { Authorization: `bearer ${TOKEN}`, Accept: "application/vnd.vimeo.*+json;version=3.4" },
    // File links expire, so refresh daily. The page itself can stay cached longer.
    next: { revalidate: DAY, tags: ["vimeo", `vimeo-${id}`] },
  });
  if (!res.ok) throw new Error(`Vimeo API ${res.status}`);
  const v = (await res.json()) as ApiVideo;

  const progressive = (v.play?.progressive ?? []).filter((f) => f.type === "video/mp4");
  const legacy = (v.files ?? []).filter((f) => f.type === "video/mp4" && f.width);
  const mp4s = (progressive.length ? progressive : legacy).sort((a, b) => (a.width ?? 0) - (b.width ?? 0));
  const hls = v.play?.hls?.link ?? v.files?.find((f) => f.quality === "hls")?.link;

  // Preview: the smallest file at least 540px wide keeps hover loops light.
  const preview = mp4s.find((f) => (f.width ?? 0) >= 540) ?? mp4s[0];
  const best = mp4s[mp4s.length - 1];

  return {
    hls,
    mp4: best?.link,
    previewMp4: preview?.link,
    duration: v.duration,
    width: v.width,
    height: v.height,
    thumbnail: v.pictures?.base_link ? `${v.pictures.base_link}_1920x1080` : undefined,
  };
}

async function fromOembed(url: string): Promise<PlaybackSources> {
  // Keystone's videos are restricted to approved embed domains. oEmbed answers for those videos
  // only when the Referer is an approved domain, so we send the live site as Referer.
  const res = await fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(url)}&width=1920`, {
    headers: { Referer: process.env.VIMEO_REFERER ?? "https://keystonefilms.com/" },
    next: { revalidate: DAY * 7, tags: ["vimeo"] },
  });
  if (!res.ok) throw new Error(`Vimeo oEmbed ${res.status}`);
  const o = (await res.json()) as { duration?: number; width?: number; height?: number; thumbnail_url?: string };
  return { duration: o.duration, width: o.width, height: o.height, thumbnail: o.thumbnail_url };
}

/** ISO 8601 duration for JSON-LD, e.g. 75 -> "PT1M15S". */
export function isoDuration(seconds?: number) {
  if (!seconds) return undefined;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `PT${m ? `${m}M` : ""}${s}S`;
}
