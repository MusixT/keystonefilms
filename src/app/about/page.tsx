import type { Metadata } from "next";
import { Suspense } from "react";
import { TeamGrid } from "@/components/about/TeamGrid";
import { PreviewVideo } from "@/components/video/PreviewVideo";
import { ListBehaviour } from "@/components/works/ListBehaviour";
import { siteCopy } from "@/content/offices";
import { team } from "@/content/team";
import { DEFAULT_DESCRIPTION } from "@/lib/seo";
import { getAllWorks } from "@/lib/wp";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "About",
  description: DEFAULT_DESCRIPTION,
  alternates: { canonical: "/about/" },
  openGraph: { title: "About", url: "/about/" },
};

export default async function AboutPage() {
  const latest = (await getAllWorks()).find((w) => w.image && w.video.provider === "vimeo");

  return (
    <>
      {/* Hero: the intro sentences over a muted, desaturated loop of the latest work */}
      <section
        data-hero
        className="relative flex min-h-[88svh] items-end overflow-hidden px-4 pt-28 pb-14 md:px-8 md:pb-20"
      >
        {latest && (
          <div aria-hidden className="absolute inset-0 opacity-45 grayscale">
            <PreviewVideo fill poster={latest.image} vimeoUrl={latest.video.url} active sizes="100vw" priority />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/50 to-ink/30" />
        <div className="relative max-w-[62rem]">
          <h1 className="label mb-6 text-mute">About Keystone Films</h1>
          {siteCopy.intro.map((p) => (
            <p
              key={p}
              className="mb-6 text-[clamp(1.5rem,3.4vw,2.75rem)] leading-[1.15] tracking-[-0.01em] text-balance"
            >
              {p}
            </p>
          ))}
        </div>
      </section>

      <section aria-labelledby="team" className="px-4 pt-14 pb-24 md:px-8 md:pt-20 md:pb-36">
        <div className="mb-10 flex items-end justify-between gap-4 border-t border-line pt-6 md:mb-14">
          <h2 id="team" className="display text-[clamp(3rem,10vw,8rem)] text-balance">
            {siteCopy.teamHeading}
          </h2>
          <span className="label mb-2 text-mute tabular-nums">({team.length})</span>
        </div>
        <TeamGrid team={team} />
      </section>

      <Suspense fallback={null}>
        <ListBehaviour />
      </Suspense>
    </>
  );
}
