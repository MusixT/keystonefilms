import type { Metadata } from "next";
import { Suspense } from "react";
import { HeroReel } from "@/components/home/HeroReel";
import { IntroStatement } from "@/components/home/IntroStatement";
import { OfficePanels } from "@/components/home/OfficePanels";
import { SectionHead } from "@/components/home/SectionHead";
import { ListBehaviour } from "@/components/works/ListBehaviour";
import { WorkGrid } from "@/components/works/WorkGrid";
import { WorkIndex } from "@/components/works/WorkIndex";
import { offices, siteCopy } from "@/content/offices";
import { toCardWork } from "@/lib/card";
import { pageMetadata, SITE_NAME } from "@/lib/seo";
import { getAllWorks } from "@/lib/wp";

export const revalidate = 3600;

export const metadata: Metadata = {
  ...pageMetadata({ title: `${SITE_NAME} | Production Company`, path: "/" }),
  title: { absolute: `${SITE_NAME} | Production Company` },
};

export default async function Home() {
  const works = await getAllWorks();
  const playable = works.filter((w) => w.image && w.video.provider === "vimeo");
  const reel = playable.slice(0, 6).map((w) => toCardWork(w));
  const commercials = works.filter((w) => w.types.includes("commercial"));
  const longFormat = works.filter((w) => w.types.includes("feature-films"));
  const [heading, accent, rest] = splitAccent(siteCopy.contactHeading);

  return (
    <>
      <HeroReel slides={reel} />

      <section aria-labelledby="home-commercials" className="px-4 pt-16 pb-20 md:px-8 md:pt-24 md:pb-32">
        <SectionHead
          id="home-commercials"
          label="Commercials"
          count={commercials.length}
          link={{ href: "/commercials/", label: "All works →" }}
        />
        <WorkGrid works={commercials.slice(0, 8).map((w) => toCardWork(w))} headingLevel="h3" priorityCount={0} />
      </section>

      <section aria-labelledby="home-long" className="px-4 pb-20 md:px-8 md:pb-32">
        <SectionHead
          id="home-long"
          label="Feature films & series"
          count={longFormat.length}
          link={{ href: "/feature-films/", label: "All →" }}
        />
        <WorkIndex works={longFormat.map((w) => toCardWork(w))} columns={false} headingLevel="h3" />
      </section>

      <section aria-labelledby="home-offices" className="pb-20 md:pb-32">
        <div className="px-4 md:px-8">
          <div className="border-t border-line pt-4" />
          <h2 id="home-offices" className="display mt-8 mb-10 text-[clamp(3rem,10vw,9rem)] text-balance md:mb-14">
            {heading}
            <em className="font-serif font-normal tracking-normal normal-case italic">{accent}</em>
            {rest}
          </h2>
        </div>
        <OfficePanels offices={offices} />
      </section>

      <section aria-label="About Keystone Films" className="px-4 pb-24 md:px-8 md:pb-40">
        <div className="border-t border-line pt-10 md:pt-16">
          <IntroStatement paragraphs={siteCopy.intro} />
        </div>
      </section>

      <Suspense fallback={null}>
        <ListBehaviour />
      </Suspense>
    </>
  );
}

/** "Global Reach, Local Touch" -> ["Global Reach, ", "Local", " Touch"]: one italic serif word per heading. */
function splitAccent(text: string): [string, string, string] {
  const words = text.split(" ");
  if (words.length < 3) return [text, "", ""];
  const i = words.length - 2;
  return [words.slice(0, i).join(" ") + " ", words[i], " " + words.slice(i + 1).join(" ")];
}
