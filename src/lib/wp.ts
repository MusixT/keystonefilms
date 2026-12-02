import "server-only";
import type { Credit, Work, WorkImage, WorkTypeSlug } from "./types";
import { parseVideoUrl } from "./video-source";

const WP_URL = (process.env.WP_URL ?? "https://keystonefilms.com").replace(/\/$/, "");
const API = `${WP_URL}/wp-json/wp/v2`;

/** ISR: pages rebuild at most hourly, or instantly via /api/revalidate (tag "works"). */
const REVALIDATE_SECONDS = 3600;

type RawWork = {
  id: number;
  slug: string;
  date: string;
  modified: string;
  title: { rendered: string };
  work_type: number[];
  acf:
    | {
        project_name?: string;
        director?: string;
        dop?: string;
        agency_name?: string;
        production?: string;
        production_service?: string;
        distributor?: string;
        featured_image_?: number | false | null;
        vimeo_link_?: string;
      }
    | [];
};

type RawTerm = { id: number; slug: string; name: string; count: number };

type RawMedia = {
  id: number;
  source_url: string;
  alt_text: string;
  media_details?: {
    width?: number;
    height?: number;
    sizes?: Record<string, { source_url: string; width: number; height: number }>;
  };
};

const CREDIT_FIELDS: Array<[keyof Exclude<RawWork["acf"], []>, string]> = [
  ["director", "Director"],
  ["dop", "D.O.P"],
  ["agency_name", "Agency"],
  ["production", "Production"],
  ["production_service", "Production Service"],
  ["distributor", "Distributor"],
];

async function wpFetch<T>(path: string): Promise<{ data: T; total: number; totalPages: number }> {
  const res = await fetch(`${API}${path}`, {
    next: { revalidate: REVALIDATE_SECONDS, tags: ["works"] },
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`WordPress ${res.status} for ${path}`);
  return {
    data: (await res.json()) as T,
    total: Number(res.headers.get("X-WP-Total") ?? 0),
    totalPages: Number(res.headers.get("X-WP-TotalPages") ?? 1),
  };
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&#038;": "&",
  "&quot;": '"',
  "&#039;": "'",
  "&#8217;": "’",
  "&#8216;": "‘",
  "&#8220;": "“",
  "&#8221;": "”",
  "&#8211;": "-",
  "&#8212;": "-",
  "&nbsp;": " ",
  "&hellip;": "…",
};

export function decodeEntities(input: string): string {
  return input
    .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (m) => {
      if (ENTITIES[m]) return ENTITIES[m];
      if (m.startsWith("&#x")) return String.fromCodePoint(parseInt(m.slice(3, -1), 16));
      if (m.startsWith("&#")) return String.fromCodePoint(parseInt(m.slice(2, -1), 10));
      return m;
    })
    .replace(/\s+/g, " ")
    .trim();
}

export async function getWorkTypes(): Promise<RawTerm[]> {
  const { data } = await wpFetch<RawTerm[]>("/work_type?per_page=100&_fields=id,slug,name,count");
  return data.map((t) => ({ ...t, name: decodeEntities(t.name) }));
}

async function getMediaMap(ids: number[]): Promise<Map<number, WorkImage>> {
  const map = new Map<number, WorkImage>();
  const unique = [...new Set(ids.filter(Boolean))];
  for (let i = 0; i < unique.length; i += 100) {
    const chunk = unique.slice(i, i + 100);
    const { data } = await wpFetch<RawMedia[]>(
      `/media?include=${chunk.join(",")}&per_page=100&_fields=id,source_url,alt_text,media_details`,
    );
    for (const m of data) {
      // Prefer the 2048 size: big enough for full-bleed, far lighter than "full" (often 2560 PNG).
      const best = m.media_details?.sizes?.["2048x2048"] ?? m.media_details?.sizes?.["full"];
      map.set(m.id, {
        src: best?.source_url ?? m.source_url,
        width: best?.width ?? m.media_details?.width ?? 1920,
        height: best?.height ?? m.media_details?.height ?? 1080,
        alt: decodeEntities(m.alt_text ?? ""),
      });
    }
  }
  return map;
}

/**
 * WordPress returns term IDs in arbitrary order, and one work (Hanhwa) is tagged both animation and
 * commercial. Pick the primary type by priority so it lands in the right list, and fall back to
 * commercial for the one untagged work (Hyundai Together We Stand). Both flagged for the client.
 */
const TYPE_PRIORITY: WorkTypeSlug[] = ["commercial", "feature-films", "animation"];

export function pickPrimaryType(types: WorkTypeSlug[]): WorkTypeSlug {
  return TYPE_PRIORITY.find((t) => types.includes(t)) ?? "commercial";
}

function toWork(raw: RawWork, termsById: Map<number, WorkTypeSlug>, media: Map<number, WorkImage>): Work {
  const acf = Array.isArray(raw.acf) ? {} : raw.acf;
  const title = decodeEntities(acf.project_name || raw.title.rendered);
  const credits: Credit[] = CREDIT_FIELDS.flatMap(([key, label]) => {
    const value = typeof acf[key] === "string" ? decodeEntities(acf[key] as string) : "";
    return value ? [{ label, value }] : [];
  });
  const types = TYPE_PRIORITY.filter((t) => raw.work_type.some((id) => termsById.get(id) === t));
  const imageId = typeof acf.featured_image_ === "number" ? acf.featured_image_ : 0;
  const image = media.get(imageId) ?? null;

  return {
    id: raw.id,
    slug: raw.slug,
    title,
    types,
    primaryType: pickPrimaryType(types),
    date: raw.date,
    modified: raw.modified,
    credits,
    director: credits.find((c) => c.label === "Director")?.value,
    image: image ? { ...image, alt: image.alt || title } : null,
    video: parseVideoUrl(acf.vimeo_link_),
  };
}

/** All works, newest first. ~100 items, so we fetch everything once and filter in memory. */
export async function getAllWorks(): Promise<Work[]> {
  const fields = "id,slug,date,modified,title,work_type,acf";
  const page = (n: number) =>
    wpFetch<RawWork[]>(`/works?per_page=100&page=${n}&orderby=date&order=desc&_fields=${fields}`);
  const [first, terms] = await Promise.all([page(1), getWorkTypes()]);
  const rest = await Promise.all(Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) => page(i + 2)));
  const raws = first.data.concat(...rest.map((r) => r.data));

  const termsById = new Map(terms.map((t) => [t.id, t.slug as WorkTypeSlug]));
  const mediaIds = raws.map((r) => (Array.isArray(r.acf) ? 0 : Number(r.acf.featured_image_) || 0));
  const media = await getMediaMap(mediaIds);

  return raws.map((r) => toWork(r, termsById, media));
}

export async function getWorksByType(type: WorkTypeSlug): Promise<Work[]> {
  return (await getAllWorks()).filter((w) => w.types.includes(type));
}

export async function getWorkBySlug(slug: string) {
  const all = await getAllWorks();
  const index = all.findIndex((w) => w.slug === slug);
  if (index === -1) return null;
  const work = all[index];
  // "Next" stays inside the same category so viewers keep watching similar work.
  const sameType = all.filter((w) => w.primaryType === work.primaryType);
  const i = sameType.findIndex((w) => w.slug === slug);
  return {
    work,
    next: sameType[(i + 1) % sameType.length],
    prev: sameType[(i - 1 + sameType.length) % sameType.length],
  };
}
