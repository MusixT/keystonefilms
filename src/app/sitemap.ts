import type { MetadataRoute } from "next";
import { getAllWorks } from "@/lib/wp";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const works = await getAllWorks();
  const latest = works[0]?.modified ?? new Date().toISOString();

  const staticRoutes = ["/", "/commercials/", "/feature-films/", "/works/", "/about/", "/contact-us/"].map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: latest,
    changeFrequency: "weekly" as const,
    priority: path === "/" ? 1 : 0.8,
  }));

  const workRoutes = works.map((w) => ({
    url: `${SITE_URL}/works/${w.slug}/`,
    lastModified: w.modified,
    changeFrequency: "monthly" as const,
    priority: 0.6,
    images: w.image ? [w.image.src] : undefined,
  }));

  return [...staticRoutes, ...workRoutes];
}
