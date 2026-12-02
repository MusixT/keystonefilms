import { getAllWorks } from "@/lib/wp";
import { getPlaybackSources } from "@/lib/vimeo";
import { SITE_URL, workDescription } from "@/lib/seo";
import { embedUrl } from "@/lib/video-source";

export const revalidate = 86400;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET() {
  const works = (await getAllWorks()).filter((w) => w.image && w.video.provider !== "none");
  const entries = await Promise.all(
    works.map(async (w) => {
      const s = await getPlaybackSources(w.video);
      const player = embedUrl(w.video);
      return `  <url>
    <loc>${SITE_URL}/works/${w.slug}/</loc>
    <video:video>
      <video:thumbnail_loc>${esc(w.image!.src)}</video:thumbnail_loc>
      <video:title>${esc(w.title)}</video:title>
      <video:description>${esc(workDescription(w))}</video:description>
      ${player ? `<video:player_loc>${esc(player)}</video:player_loc>` : ""}
      ${s.duration ? `<video:duration>${Math.round(s.duration)}</video:duration>` : ""}
      <video:publication_date>${new Date(w.date).toISOString()}</video:publication_date>
    </video:video>
  </url>`;
    }),
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${entries.join("\n")}
</urlset>`;

  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
