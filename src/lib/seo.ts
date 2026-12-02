import type { Work, PlaybackSources } from "./types";
import { offices, siteCopy, socials } from "@/content/offices";
import { embedUrl } from "./video-source";
import { isoDuration } from "./vimeo";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://keystonefilms.com").replace(/\/$/, "");
export const SITE_NAME = "Keystone Films";
export const IS_PRODUCTION = process.env.NEXT_PUBLIC_SITE_ENV === "production";

/** Meta description built only from existing site copy. */
export const DEFAULT_DESCRIPTION = siteCopy.intro.join(" ");

export const typeLabel = {
  commercial: "Commercial",
  "feature-films": "Feature film & series",
  animation: "Animation",
} as const;

/**
 * Per-page metadata: title, description, canonical and Open Graph in one place, so every route
 * carries a share image (Next replaces, not merges, a parent's openGraph when a page sets its own).
 */
export function pageMetadata({
  title,
  path,
  description = DEFAULT_DESCRIPTION,
  image = "/og/",
  type = "website",
}: {
  title: string;
  path: string;
  description?: string;
  image?: string;
  type?: "website" | "video.other";
}) {
  const shareTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  const images = [{ url: image, width: 1200, height: 630, alt: shareTitle }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type, title: shareTitle, description, url: path, siteName: SITE_NAME, locale: "en_US", images },
    twitter: { card: "summary_large_image" as const, title: shareTitle, description, images: [image] },
  };
}

export function workDescription(work: Work) {
  const credits = work.credits.map((c) => `${c.label}: ${c.value}`).join(" · ");
  return `${work.title}. ${typeLabel[work.primaryType]} by ${SITE_NAME}. ${credits}`.slice(0, 300);
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    description: DEFAULT_DESCRIPTION,
    sameAs: Object.values(socials),
    // One LocalBusiness per office: helps "production company [city]" searches.
    subOrganization: offices.map((o) => ({
      "@type": "LocalBusiness",
      "@id": `${SITE_URL}/contact-us/#${o.id}`,
      name: `${SITE_NAME} ${o.country}`,
      url: `${SITE_URL}/contact-us/`,
      telephone: o.phone,
      email: o.contacts.find((c) => c.email)?.email,
      address: {
        "@type": "PostalAddress",
        streetAddress: o.addressLines[0],
        addressLocality: o.city,
        addressCountry: o.country,
      },
    })),
  };
}

export function videoJsonLd(work: Work, sources: PlaybackSources) {
  const thumb = work.image?.src ?? sources.thumbnail;
  if (!thumb) return null;
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: work.title,
    description: workDescription(work),
    thumbnailUrl: [thumb],
    uploadDate: new Date(work.date).toISOString(),
    duration: isoDuration(sources.duration),
    embedUrl: embedUrl(work.video),
    contentUrl: sources.mp4,
    url: `${SITE_URL}/works/${work.slug}/`,
    productionCompany: { "@id": `${SITE_URL}/#organization` },
    director: work.director ? { "@type": "Person", name: work.director } : undefined,
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: `${SITE_URL}${it.path}`,
    })),
  };
}

/** Render with <JsonLd data={...} /> in server components. */
export function jsonLdScript(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
