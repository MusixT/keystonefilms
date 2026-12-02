import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WorkCard } from "@/components/works/WorkCard";
import { WorkListProvider } from "@/components/works/WorkListContext";
import { toCardWork } from "@/lib/card";
import { IS_PRODUCTION } from "@/lib/seo";
import { getPlaybackSources } from "@/lib/vimeo";
import { getAllWorks } from "@/lib/wp";
import { DevIndex } from "./DevIndex";
import { DevPlayer } from "./DevPlayer";

export const metadata: Metadata = { title: "Player test", robots: { index: false, follow: false } };

/** Phase 3 test bench: one player, four cards, a mini index. Never available in production. */
type Props = { searchParams: Promise<{ file?: string }> };

export default async function DevPlayerPage({ searchParams }: Props) {
  if (IS_PRODUCTION) notFound();
  // ?file=<mp4/webm/m3u8 URL> runs the same player through the file engine (option A path, and for testing
  // where Vimeo can't play, e.g. headless browsers).
  const { file } = await searchParams;
  const works = await getAllWorks();
  const commercials = works.filter((w) => w.primaryType === "commercial" && w.video.provider === "vimeo");
  const films = works.filter((w) => w.primaryType === "feature-films").slice(0, 5);
  const main = commercials.find((w) => w.slug === "the-opel-corsa") ?? commercials[0];
  const cards = commercials.filter((w) => w !== main).slice(0, 4);
  const [sources, ...cardSources] = await Promise.all([main, ...cards].map((w) => getPlaybackSources(w.video)));

  return (
    <div className="px-4 pt-24 pb-24 md:px-8">
      <p className="label text-mute">Dev / player</p>
      <h1 className="display mt-2 mb-6 text-5xl">{main.title}</h1>
      <DevPlayer
        title={main.title}
        source={main.video}
        sources={file ? { ...sources, ...(file.includes(".m3u8") ? { hls: file } : { mp4: file }) } : sources}
        poster={main.image}
        nextTitle={cards[0]?.title}
      />
      <p className="label mt-4 text-mute">
        Keys: Space/K play · F fullscreen · M mute · T theater · ← → 5s · N next · Esc exit theater
      </p>

      <h2 className="label mt-16 mb-6 text-mute">[ Cards ]</h2>
      <WorkListProvider>
        <div className="grid gap-x-6 gap-y-12 md:grid-cols-2">
          {cards.map((w, i) => (
            <WorkCard key={w.slug} work={toCardWork(w, cardSources[i])} headingLevel="h3" />
          ))}
        </div>
      </WorkListProvider>

      <h2 className="label mt-16 mb-6 text-mute">[ Index ]</h2>
      <DevIndex works={films.map((w) => toCardWork(w))} />
      <div className="h-[60vh]" />
    </div>
  );
}
