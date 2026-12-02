import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { VideoPlayer } from "@/components/video/VideoPlayer";
import { getAllWorks, getWorkBySlug } from "@/lib/wp";
import { getPlaybackSources } from "@/lib/vimeo";
import { breadcrumbJsonLd, jsonLdScript, typeLabel, videoJsonLd, workDescription } from "@/lib/seo";

export const revalidate = 3600;
export const dynamicParams = true; // new works render on first visit, then get cached

export async function generateStaticParams() {
  return (await getAllWorks()).map((w) => ({ slug: w.slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const data = await getWorkBySlug(slug);
  if (!data) return {};
  const { work } = data;
  return {
    title: work.director ? `${work.title} by ${work.director}` : work.title,
    description: workDescription(work),
    alternates: { canonical: `/works/${work.slug}/` },
    openGraph: {
      type: "video.other",
      title: work.title,
      description: workDescription(work),
      images: work.image ? [{ url: work.image.src, width: work.image.width, height: work.image.height }] : undefined,
    },
  };
}

const listPath = { commercial: "/commercials/", "feature-films": "/feature-films/", animation: "/works/" } as const;

export default async function WorkPage({ params }: Params) {
  const { slug } = await params;
  const data = await getWorkBySlug(slug);
  if (!data) notFound();
  const { work, next } = data;
  const sources = await getPlaybackSources(work.video);
  const video = videoJsonLd(work, sources);

  return (
    <div className="min-h-dvh pt-16 md:pt-[72px]">
      {video && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(video)} />}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript(
          breadcrumbJsonLd([
            { name: "Works", path: "/works/" },
            { name: work.title, path: `/works/${work.slug}/` },
          ]),
        )}
      />

      {/* Phase 4: full-viewport stage, CLOSE top-left, NEXT preview bottom-right, view transition from the card. */}
      <VideoPlayer title={work.title} source={work.video} sources={sources} poster={work.image} />

      <section className="grid gap-8 px-4 py-10 md:grid-cols-[1fr_auto] md:px-8">
        <div>
          <p className="label text-mute">{typeLabel[work.primaryType]}</p>
          <h1 className="display mt-3 text-5xl md:text-8xl">{work.title}</h1>
        </div>
        <dl className="label grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 self-end">
          {work.credits.map((c) => (
            <div key={c.label} className="contents">
              <dt className="text-mute">{c.label}</dt>
              <dd className="text-paper">{c.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <nav className="label flex justify-between border-t border-line px-4 py-6 md:px-8">
        <Link href={listPath[work.primaryType]}>[ Close ]</Link>
        {next && next.slug !== work.slug && <Link href={`/works/${next.slug}/`}>Next: {next.title} →</Link>}
      </nav>
    </div>
  );
}
