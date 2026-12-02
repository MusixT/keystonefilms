import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DecodeText } from "@/components/work/DecodeText";
import { WorkStage } from "@/components/work/WorkStage";
import { WorkGrid } from "@/components/works/WorkGrid";
import { toCardWork } from "@/lib/card";
import { breadcrumbJsonLd, jsonLdScript, typeLabel, videoJsonLd, workDescription } from "@/lib/seo";
import { getPlaybackSources } from "@/lib/vimeo";
import { getAllWorks, getWorkBySlug } from "@/lib/wp";
import { listPathForType, moreLabel } from "@/lib/works-nav";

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
  const title = work.director ? `${work.title} by ${work.director}` : work.title;
  return {
    title,
    description: workDescription(work),
    alternates: { canonical: `/works/${work.slug}/` },
    openGraph: {
      type: "video.other",
      title,
      description: workDescription(work),
      url: `/works/${work.slug}/`,
      images: work.image ? [{ url: work.image.src, width: work.image.width, height: work.image.height }] : undefined,
    },
  };
}

export default async function WorkPage({ params }: Params) {
  const { slug } = await params;
  const data = await getWorkBySlug(slug);
  if (!data) notFound();
  const { work, next } = data;
  const all = await getAllWorks();
  const [sources, nextSources] = await Promise.all([
    getPlaybackSources(work.video),
    next && next.slug !== work.slug ? getPlaybackSources(next.video) : Promise.resolve(undefined),
  ]);
  const video = videoJsonLd(work, sources);
  const listPath = listPathForType[work.primaryType];
  const nextCard = next && next.slug !== work.slug ? toCardWork(next, nextSources) : null;

  // "More from this type": the 4 works after this one in the same type (wrapping), skipping NEXT.
  const sameType = all.filter((w) => w.primaryType === work.primaryType && w.slug !== work.slug);
  const start = Math.max(
    0,
    sameType.findIndex((w) => w.slug === next?.slug),
  );
  const more = [...sameType.slice(start + 1), ...sameType.slice(0, start + 1)]
    .filter((w) => w.slug !== next?.slug)
    .slice(0, 4)
    .map((w) => toCardWork(w));

  const subtitle = [typeLabel[work.primaryType], work.director].filter(Boolean).join(" · ");

  return (
    <article>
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

      <WorkStage
        key={work.slug}
        slug={work.slug}
        title={work.title}
        subtitle={subtitle}
        source={work.video}
        sources={sources}
        poster={work.image}
        next={nextCard}
        fallbackListPath={listPath}
      />

      <section className="grid gap-10 px-4 pt-10 pb-16 md:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] md:gap-16 md:px-8 md:pt-16 md:pb-24">
        <div>
          <p className="label text-mute">{typeLabel[work.primaryType]}</p>
          <h1 className="display mt-3 text-[clamp(2.75rem,10vw,8rem)] text-balance break-words">{work.title}</h1>
        </div>
        {work.credits.length > 0 && (
          <dl className="label grid grid-cols-[minmax(7rem,auto)_1fr] gap-x-6 gap-y-3 self-end border-t border-line pt-5 md:border-0 md:pt-0">
            {work.credits.map((c, i) => (
              <div key={c.label} className="contents">
                <dt className="text-mute">{c.label}</dt>
                <dd className="text-paper">
                  <DecodeText text={c.value} delay={i * 40} />
                </dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      {more.length > 0 && (
        <section aria-labelledby="more-heading" className="border-t border-line px-4 pt-10 pb-24 md:px-8 md:pt-14">
          <h2 id="more-heading" className="label mb-8 text-mute">
            [ {moreLabel[work.primaryType]} ]
          </h2>
          <WorkGrid works={more} headingLevel="h3" priorityCount={0} />
        </section>
      )}
    </article>
  );
}
