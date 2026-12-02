import type { NextConfig } from "next";

const isProd = process.env.NEXT_PUBLIC_SITE_ENV === "production";

const nextConfig: NextConfig = {
  // Keeps every existing WordPress URL identical (/works/slug/, /about/, /contact-us/).
  trailingSlash: true,
  images: {
    // Sandboxes whose HTTPS proxy the image optimizer can't use: NEXT_IMAGE_UNOPTIMIZED=1. Never on Vercel.
    unoptimized: process.env.NEXT_IMAGE_UNOPTIMIZED === "1",
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "keystonefilms.com", pathname: "/wp-content/uploads/**" },
      { protocol: "https", hostname: "cms.keystonefilms.com", pathname: "/wp-content/uploads/**" },
      { protocol: "https", hostname: "i.vimeocdn.com" },
    ],
  },
  async headers() {
    const headers = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ];
    // Staging and previews: belt and braces on top of robots.ts.
    if (!isProd) headers.push({ key: "X-Robots-Tag", value: "noindex, nofollow" });
    return [{ source: "/:path*", headers }];
  },
  async redirects() {
    return [
      // Old test slugs from WordPress. Update once the client renames them in the CMS.
      // { source: "/works/test-project/", destination: "/works/samsung-ww900/", permanent: true },
      // { source: "/works/test-project-2/", destination: "/works/zipel-chef-collection-directors-cut/", permanent: true },
    ];
  },
};

export default nextConfig;
