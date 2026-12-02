import type { MetadataRoute } from "next";
import { IS_PRODUCTION, SITE_URL } from "@/lib/seo";

/** Staging and previews are never indexed. Only NEXT_PUBLIC_SITE_ENV=production opens the doors. */
export default function robots(): MetadataRoute.Robots {
  if (!IS_PRODUCTION) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/"] },
    sitemap: [`${SITE_URL}/sitemap.xml`, `${SITE_URL}/video-sitemap.xml`],
    host: SITE_URL,
  };
}
