import type { VideoSource } from "./types";

/**
 * Parses the ACF `vimeo_link_` value. Handles:
 * https://vimeo.com/123, https://vimeo.com/123/abcdef (unlisted hash), https://vimeo.com/123?h=abcdef,
 * https://player.vimeo.com/video/123?h=abcdef, https://www.youtube.com/watch?v=ID, https://youtu.be/ID
 */
export function parseVideoUrl(raw: string | null | undefined): VideoSource {
  const value = (raw ?? "").trim();
  if (!value) return { provider: "none", url: "" };

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { provider: "none", url: value };
  }

  const host = url.hostname.replace(/^www\./, "");

  if (host.endsWith("vimeo.com")) {
    const parts = url.pathname.split("/").filter(Boolean);
    const idIndex = parts.findIndex((p) => /^\d+$/.test(p));
    if (idIndex === -1) return { provider: "none", url: value };
    const id = parts[idIndex];
    const pathHash = parts[idIndex + 1] && /^[0-9a-f]{6,}$/i.test(parts[idIndex + 1]) ? parts[idIndex + 1] : undefined;
    const hash = url.searchParams.get("h") ?? pathHash;
    return { provider: "vimeo", id, hash: hash ?? undefined, url: canonicalVimeoUrl(id, hash ?? undefined) };
  }

  if (host === "youtube.com" || host === "m.youtube.com") {
    const id = url.searchParams.get("v");
    if (id) return { provider: "youtube", id, url: `https://www.youtube.com/watch?v=${id}` };
  }
  if (host === "youtu.be") {
    const id = url.pathname.slice(1);
    if (id) return { provider: "youtube", id, url: `https://www.youtube.com/watch?v=${id}` };
  }

  return { provider: "none", url: value };
}

/**
 * Keystone's Vimeo videos refuse to play on unapproved domains (localhost, *.vercel.app).
 * In development, set NEXT_PUBLIC_VIMEO_DEV_URL to any public Vimeo video to test the player.
 * Never set it on staging or production.
 */
export function playableVimeoUrl(url: string) {
  const dev = process.env.NEXT_PUBLIC_VIMEO_DEV_URL;
  return process.env.NODE_ENV === "development" && dev ? dev : url;
}

export function canonicalVimeoUrl(id: string, hash?: string) {
  return hash ? `https://vimeo.com/${id}/${hash}` : `https://vimeo.com/${id}`;
}

export function embedUrl(source: VideoSource): string | undefined {
  if (source.provider === "vimeo") {
    return `https://player.vimeo.com/video/${source.id}${source.hash ? `?h=${source.hash}` : ""}`;
  }
  if (source.provider === "youtube") return `https://www.youtube-nocookie.com/embed/${source.id}`;
  return undefined;
}
